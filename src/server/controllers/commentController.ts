import { Response } from "express";
import { collection, doc, getDoc, getDocs, setDoc, deleteDoc, query, where, orderBy, updateDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

/**
 * Get comments for a specific blog content
 */
export async function getComments(req: AuthenticatedRequest, res: Response) {
  try {
    const { blogId } = req.params;

    if (!blogId) {
      return res.status(400).json({ error: "Missing Target Blog ID parameter." });
    }

    const commentsRef = collection(db, "comments");
    const q = query(
      commentsRef,
      where("blogId", "==", blogId),
      orderBy("createdAt", "asc")
    );

    const querySnapshot = await getDocs(q);
    const commentsList = querySnapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    }));

    return res.status(200).json({ comments: commentsList });
  } catch (error: any) {
    console.error("[Comment Controller - GET Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to retrieve comments." });
  }
}

/**
 * Add a new comment to a blog post
 */
export async function createComment(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized. Missing user context." });
    }

    const { blogId, content } = req.body;
    const { uid, displayName } = req.user;

    // Verify parent blog exists
    const blogDocRef = doc(db, "blogs", blogId);
    const blogSnap = await getDoc(blogDocRef);

    if (!blogSnap.exists()) {
      return res.status(404).json({ error: "Cannot add comment; referenced blog post does not exist." });
    }

    // Allocate comment reference with auto id
    const newCommentRef = doc(collection(db, "comments"));
    const commentId = newCommentRef.id;

    const comment = {
      id: commentId,
      blogId,
      content: content.trim(),
      authorId: uid,
      authorName: displayName,
      createdAt: new Date().toISOString(),
    };

    // Save comment
    await setDoc(newCommentRef, comment);

    // Dynamic incremental updates to commentsCount inside Parent Blog
    const currentCount = blogSnap.data().commentsCount || 0;
    await updateDoc(blogDocRef, { commentsCount: currentCount + 1 });

    return res.status(201).json({
      message: "Comment added successfully",
      comment,
    });
  } catch (error: any) {
    console.error("[Comment Controller - Save Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to post comment." });
  }
}

/**
 * Delete an existing comment (Comment Author only)
 */
export async function deleteComment(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized. Missing user context." });
    }

    const { id } = req.params;
    const { uid } = req.user;

    const commentDocRef = doc(db, "comments", id);
    const commentSnap = await getDoc(commentDocRef);

    if (!commentSnap.exists()) {
      return res.status(404).json({ error: "Comment to delete does not exist." });
    }

    const commentData = commentSnap.data();

    // Verify ownership
    if (commentData.authorId !== uid) {
      return res.status(403).json({ error: "Access denied. You can only delete your own comments." });
    }

    // Delete comment
    await deleteDoc(commentDocRef);

    // Update parent blog comment count
    const blogDocRef = doc(db, "blogs", commentData.blogId);
    const blogSnap = await getDoc(blogDocRef);
    if (blogSnap.exists()) {
      const currentCount = blogSnap.data().commentsCount || 0;
      await updateDoc(blogDocRef, { commentsCount: Math.max(0, currentCount - 1) });
    }

    return res.status(200).json({
      message: "Comment deleted successfully",
      id,
    });
  } catch (error: any) {
    console.error("[Comment Controller - Delete Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to delete comment." });
  }
}
