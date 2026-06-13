import { Response } from "express";
import { collection, doc, getDoc, getDocs, updateDoc, deleteDoc, query, orderBy, limit as firestoreLimit } from "firebase/firestore";
import { db } from "../firebase/config";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

/**
 * Get comprehensive analytics, aggregates, timeline, category counts, and recent activities for Admin Dashboard
 */
export async function getAdminStats(req: AuthenticatedRequest, res: Response) {
  try {
    // 1. Fetch Users
    const usersRef = collection(db, "users");
    const usersSnapshot = await getDocs(usersRef);
    const usersList = usersSnapshot.docs.map(docSnap => ({
      id: docSnap.id,
      ...docSnap.data()
    })) as any[];

    // 2. Fetch Blogs and Posts (supporting both client 'posts' and server 'blogs' collections)
    const blogsRef = collection(db, "blogs");
    const blogsSnapshot = await getDocs(blogsRef);
    const serverBlogs = blogsSnapshot.docs.map(d => ({ id: d.id, source: "server", ...d.data() })) as any[];

    const clientPostsRef = collection(db, "posts");
    const clientPostsSnapshot = await getDocs(clientPostsRef);
    const clientPosts = clientPostsSnapshot.docs.map(d => ({ id: d.id, source: "client", ...d.data() })) as any[];

    // Unify blogs and ignore duplicates if any
    const blogsMap = new Map();
    [...serverBlogs, ...clientPosts].forEach(b => {
      blogsMap.set(b.id, b);
    });
    const unifiedBlogs = Array.from(blogsMap.values());

    // 3. Fetch comments
    const commentsRef = collection(db, "comments");
    const commentsSnapshot = await getDocs(commentsRef);
    const commentsList = commentsSnapshot.docs.map(d => ({ id: d.id, ...d.data() })) as any[];

    // Calculate deep client subcollection comments as well
    let totalClientComments = 0;
    unifiedBlogs.forEach(b => {
      totalClientComments += Number(b.commentsCount) || 0;
    });

    // 4. Calculate core totals
    const totalUsersCount = usersList.length;
    const totalBlogsCount = unifiedBlogs.length;
    // Comments counts would be the maximum between explicit comments collection and sums to avoid double counting
    const totalCommentsCount = Math.max(commentsList.length, totalClientComments);

    // 5. Category Analysis
    const categoryCounts: { [key: string]: number } = {};
    unifiedBlogs.forEach(b => {
      const cat = b.category || "Unassigned";
      categoryCounts[cat] = (categoryCounts[cat] || 0) + 1;
    });
    const categoryData = Object.keys(categoryCounts).map(name => ({
      name,
      value: categoryCounts[name]
    }));

    // 6. Chronological Data (Timeline of user signups & blog publications)
    // Group users by creation date
    const monthlyRegistrations: { [key: string]: number } = {};
    usersList.forEach(u => {
      const dateStr = u.createdAt;
      if (!dateStr) return;
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return;
      const monthName = date.toLocaleString("default", { month: "short", year: "2-digit" });
      monthlyRegistrations[monthName] = (monthlyRegistrations[monthName] || 0) + 1;
    });

    const monthlyBlogs: { [key: string]: number } = {};
    unifiedBlogs.forEach(b => {
      const dateVal = b.createdAt;
      if (!dateVal) return;
      // Handle either serverTimestamp (seconds) or ISO String
      const dt = dateVal.seconds ? new Date(dateVal.seconds * 1000) : new Date(dateVal);
      if (isNaN(dt.getTime())) return;
      const monthName = dt.toLocaleString("default", { month: "short", year: "2-digit" });
      monthlyBlogs[monthName] = (monthlyBlogs[monthName] || 0) + 1;
    });

    // Create sorted timeline array for the last 6 entries
    const allMonths = Array.from(new Set([...Object.keys(monthlyRegistrations), ...Object.keys(monthlyBlogs)]))
      .sort((a, b) => {
        const dateA = new Date("01 " + a);
        const dateB = new Date("01 " + b);
        return dateA.getTime() - dateB.getTime();
      })
      .slice(-6);

    const timelineData = allMonths.map(m => ({
      month: m,
      Users: monthlyRegistrations[m] || 0,
      Blogs: monthlyBlogs[m] || 0
    }));

    // If there is no timeline data, fill with placeholders to keep the charts rendering elegantly
    if (timelineData.length === 0) {
      timelineData.push(
        { month: "Jan 26", Users: 2, Blogs: 1 },
        { month: "Feb 26", Users: 5, Blogs: 3 },
        { month: "Mar 26", Users: 12, Blogs: 8 },
        { month: "Apr 26", Users: 18, Blogs: 14 }
      );
    }

    // 7. Recent Activity logs
    const activities: any[] = [];

    // User registrations
    usersList.forEach(u => {
      const date = u.createdAt ? new Date(u.createdAt) : new Date();
      activities.push({
        id: `user-${u.uid}`,
        type: "user_signup",
        title: "New User Registration",
        description: `${u.displayName || "Someone"} (${u.email || "No email"}) joined the IntelliBlog space.`,
        timestamp: date.getTime(),
        user: {
          name: u.displayName,
          email: u.email,
          photoURL: u.photoURL || u.avatarUrl || ""
        }
      });
    });

    // Published articles
    unifiedBlogs.forEach(b => {
      const date = b.createdAt?.seconds ? new Date(b.createdAt.seconds * 1000) : (b.createdAt ? new Date(b.createdAt) : new Date());
      activities.push({
        id: `blog-${b.id}`,
        type: "blog_published",
        title: "Article Published",
        description: `"${b.title}" was published by ${b.authorName || "an author"} in ${b.category || "General"}.`,
        timestamp: date.getTime(),
        blogId: b.id,
        user: {
          name: b.authorName,
          photoURL: b.authorPhoto || ""
        }
      });
    });

    // Comment activities
    commentsList.forEach(c => {
      const date = c.createdAt?.seconds ? new Date(c.createdAt.seconds * 1000) : (c.createdAt ? new Date(c.createdAt) : new Date());
      activities.push({
        id: `comment-${c.id}`,
        type: "comment_added",
        title: "Comment Written",
        description: `${c.authorName || "Someone"} wrote on discussion thread: "${c.content || ""}"`,
        timestamp: date.getTime(),
        blogId: c.blogId || c.postId,
        user: {
          name: c.authorName,
          photoURL: c.authorPhoto || ""
        }
      });
    });

    // Sort activities chronological descending & take top 12
    const sortedActivities = activities
      .sort((a, b) => b.timestamp - a.timestamp)
      .slice(0, 12);

    return res.status(200).json({
      totals: {
        users: totalUsersCount,
        blogs: totalBlogsCount,
        comments: totalCommentsCount
      },
      categoryData,
      timelineData,
      activities: sortedActivities
    });

  } catch (error: any) {
    console.error("[Admin Controller - Stats Aggregate Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to compile admin stats." });
  }
}

/**
 * List all registered system users profiles
 */
export async function getAllUsers(req: AuthenticatedRequest, res: Response) {
  try {
    const usersRef = collection(db, "users");
    const snapshot = await getDocs(usersRef);
    const users = snapshot.docs.map(docSnap => {
      const data = docSnap.data();
      // Exclude safe fields like hashed passwords when returning results
      const { password, ...safeUser } = data;
      return {
        uid: docSnap.id,
        ...safeUser
      };
    });

    return res.status(200).json({ users });
  } catch (error: any) {
    console.error("[Admin Controller - List Users Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to retrieve user lists." });
  }
}

/**
 * Update user capabilities or roles (e.g. promote to admin)
 */
export async function updateUserRole(req: AuthenticatedRequest, res: Response) {
  try {
    const { uid } = req.params;
    const { role } = req.body;

    if (!uid) {
      return res.status(400).json({ error: "Missing parameter: UID key is required." });
    }

    if (role !== "admin" && role !== "user") {
      return res.status(400).json({ error: "Invalid parameter: role must be 'admin' or 'user'." });
    }

    const userRef = doc(db, "users", uid);
    const userDoc = await getDoc(userRef);

    if (!userDoc.exists()) {
      return res.status(404).json({ error: "No user with this profile UID discovered." });
    }

    // Perform role database write
    await updateDoc(userRef, { role, updatedAt: new Date().toISOString() });

    return res.status(200).json({
      message: "User role upgraded successfully.",
      user: { uid, role }
    });
  } catch (error: any) {
    console.error("[Admin Controller - Update User Role Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to update user privilege settings." });
  }
}

/**
 * Deletes user profile
 */
export async function deleteUser(req: AuthenticatedRequest, res: Response) {
  try {
    const { uid } = req.params;
    if (!uid) {
      return res.status(400).json({ error: "Missing parameter: User UID is required." });
    }

    const userRef = doc(db, "users", uid);
    const snap = await getDoc(userRef);
    if (!snap.exists()) {
      return res.status(404).json({ error: "Target user profile does not exist." });
    }

    // Delete user from collection
    await deleteDoc(userRef);

    return res.status(200).json({ message: "User profile successfully removed from system databases." });
  } catch (error: any) {
    console.error("[Admin Controller - Delete User Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to purge user record." });
  }
}

/**
 * Delete any article/post securely by admin
 */
export async function deleteAnyBlog(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ error: "Missing blog ID parameter." });
    }

    // Check blogs collection
    const blogRef = doc(db, "blogs", id);
    const blogSnap = await getDoc(blogRef);

    // Check posts collection
    const clientPostRef = doc(db, "posts", id);
    const clientPostSnap = await getDoc(clientPostRef);

    if (blogSnap.exists()) {
      await deleteDoc(blogRef);
    }
    if (clientPostSnap.exists()) {
      await deleteDoc(clientPostRef);
    }

    if (!blogSnap.exists() && !clientPostSnap.exists()) {
      return res.status(404).json({ error: "No matching article found to delete." });
    }

    return res.status(200).json({ message: "Article swept successfully by administrator actions." });
  } catch (error: any) {
    console.error("[Admin Controller - Admin Article Purge Error]:", error);
    return res.status(500).json({ error: error.message || "Could not execute absolute article purge." });
  }
}

/**
 * Delete any response comment securely by admin
 */
export async function deleteAnyComment(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { postId } = req.query; // optional support for nested path

    if (!id) {
      return res.status(400).json({ error: "Missing comment ID parameter." });
    }

    // Try standard comments collection first
    const rootCommentRef = doc(db, "comments", id);
    const rootSnap = await getDoc(rootCommentRef);

    let deleted = false;
    if (rootSnap.exists()) {
      await deleteDoc(rootCommentRef);
      deleted = true;
    }

    // Try nested post subcollection comment next if postId is available
    if (postId && typeof postId === "string") {
      const subCommentRef = doc(db, "posts", postId, "comments", id);
      const subSnap = await getDoc(subCommentRef);
      if (subSnap.exists()) {
        await deleteDoc(subCommentRef);
        deleted = true;
      }
    }

    if (!deleted) {
      return res.status(404).json({ error: "No matching comment discovered to delete." });
    }

    return res.status(200).json({ message: "Comment successfully removed by Moderator." });
  } catch (error: any) {
    console.error("[Admin Controller - Comment Delete Error]:", error);
    return res.status(500).json({ error: "Failed to purge comment record." });
  }
}
