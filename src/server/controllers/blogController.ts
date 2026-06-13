import { Response } from "express";
import { collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where, orderBy } from "firebase/firestore";
import { db } from "../firebase/config";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

/**
 * Get all blog posts, with optional search, category, author filters, custom sorting, and pagination
 */
export async function getAllBlogs(req: AuthenticatedRequest, res: Response) {
  try {
    const { category, search, author, sortBy, page = "1", limit = "6" } = req.query;

    const blogsRef = collection(db, "blogs");
    // Get all matching logs to prevent index errors on complex nested where/order combinations in Firestore
    const querySnapshot = await getDocs(blogsRef);
    let blogsList = querySnapshot.docs.map((docSnap) => ({
      id: docSnap.id,
      ...docSnap.data(),
    })) as any[];

    // 1. Filter by Category
    if (category && typeof category === "string" && category.toLowerCase() !== "all") {
      blogsList = blogsList.filter(
        (blog) => blog.category && blog.category.toLowerCase() === category.toLowerCase()
      );
    }

    // 2. Filter by Author (ID or Name)
    if (author && typeof author === "string") {
      const authorQuery = author.toLowerCase();
      blogsList = blogsList.filter(
        (blog) =>
          (blog.authorId && blog.authorId.toLowerCase() === authorQuery) ||
          (blog.authorName && blog.authorName.toLowerCase().includes(authorQuery))
      );
    }

    // 3. Live Text Search (Title, content, author, tags)
    if (search && typeof search === "string") {
      const searchTerm = search.toLowerCase().trim();
      blogsList = blogsList.filter(
        (blog) =>
          (blog.title && blog.title.toLowerCase().includes(searchTerm)) ||
          (blog.content && blog.content.toLowerCase().includes(searchTerm)) ||
          (blog.authorName && blog.authorName.toLowerCase().includes(searchTerm)) ||
          (Array.isArray(blog.tags) && blog.tags.some((tag: string) => tag.toLowerCase().includes(searchTerm)))
      );
    }

    // 4. Custom Sorting Strategy
    if (sortBy && typeof sortBy === "string") {
      const sortValue = sortBy.toLowerCase();
      if (sortValue === "popular") {
        // Sort by likesCount descending, then commentsCount descending
        blogsList.sort((a, b) => {
          const likesA = Number(a.likesCount) || 0;
          const likesB = Number(b.likesCount) || 0;
          if (likesB !== likesA) return likesB - likesA;
          const commA = Number(a.commentsCount) || 0;
          const commB = Number(b.commentsCount) || 0;
          return commB - commA;
        });
      } else {
        // Default default/latest: Sort by createdAt/updatedAt timestamp/ISO-string descending
        blogsList.sort((a, b) => {
          const timeA = new Date(a.createdAt || 0).getTime();
          const timeB = new Date(b.createdAt || 0).getTime();
          return timeB - timeA;
        });
      }
    } else {
      // Default latest sorting
      blogsList.sort((a, b) => {
        const timeA = new Date(a.createdAt || 0).getTime();
        const timeB = new Date(b.createdAt || 0).getTime();
        return timeB - timeA;
      });
    }

    // 5. Pagination calculation
    const pageNum = parseInt(page as string, 10) || 1;
    const limitNum = parseInt(limit as string, 10) || 6;
    const totalBlogs = blogsList.length;
    const totalPages = Math.ceil(totalBlogs / limitNum);

    const startIndex = (pageNum - 1) * limitNum;
    const paginatedBlogs = blogsList.slice(startIndex, startIndex + limitNum);

    return res.status(200).json({
      blogs: paginatedBlogs,
      pagination: {
        total: totalBlogs,
        totalPages,
        page: pageNum,
        limit: limitNum,
      }
    });
  } catch (error: any) {
    console.error("[Blog Controller - GET ALL Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to retrieve blog posts." });
  }
}

/**
 * Get a single blog post by its document ID
 */
export async function getBlogById(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const blogDocRef = doc(db, "blogs", id);
    const docSnap = await getDoc(blogDocRef);

    if (!docSnap.exists()) {
      return res.status(404).json({ error: "Blog post not found." });
    }

    return res.status(200).json({
      blog: {
        id: docSnap.id,
        ...docSnap.data(),
      },
    });
  } catch (error: any) {
    console.error("[Blog Controller - GET ONE Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to retrieve the blog post." });
  }
}

/**
 * Create a new blog post
 */
export async function createBlog(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized. Missing user context." });
    }

    const { title, content, category, tags, coverUrl } = req.body;
    const { uid, displayName } = req.user;

    // Generate blog document with custom auto ID
    const newBlogRef = doc(collection(db, "blogs"));
    const blogId = newBlogRef.id;

    const blogPost = {
      id: blogId,
      title: title.trim(),
      content: content.trim(),
      category: category ? category.trim() : "Uncategorized",
      tags: Array.isArray(tags) ? tags : [],
      coverUrl: coverUrl ? coverUrl.trim() : "",
      authorId: uid,
      authorName: displayName,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      likesCount: 0,
      commentsCount: 0,
    };

    await setDoc(newBlogRef, blogPost);

    return res.status(201).json({
      message: "Blog post created successfully",
      blog: blogPost,
    });
  } catch (error: any) {
    console.error("[Blog Controller - Save Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to create a new blog post." });
  }
}

/**
 * Update an existing blog post (Author only)
 */
export async function updateBlog(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized. Missing user context." });
    }

    const { id } = req.params;
    const { title, content, category, tags, coverUrl } = req.body;
    const { uid } = req.user;

    const blogDocRef = doc(db, "blogs", id);
    const blogSnap = await getDoc(blogDocRef);

    if (!blogSnap.exists()) {
      return res.status(404).json({ error: "Blog post to update does not exist." });
    }

    const blogData = blogSnap.data();

    // Verify ownership
    if (blogData.authorId !== uid) {
      return res.status(403).json({ error: "Access denied. You can only edit your own blog posts." });
    }

    const updatedData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (title !== undefined) updatedData.title = title.trim();
    if (content !== undefined) updatedData.content = content.trim();
    if (category !== undefined) updatedData.category = category ? category.trim() : "Uncategorized";
    if (tags !== undefined) updatedData.tags = Array.isArray(tags) ? tags : [];
    if (coverUrl !== undefined) updatedData.coverUrl = coverUrl ? coverUrl.trim() : "";

    await updateDoc(blogDocRef, updatedData);

    return res.status(200).json({
      message: "Blog post updated successfully",
      blog: {
        id,
        ...blogData,
        ...updatedData,
      },
    });
  } catch (error: any) {
    console.error("[Blog Controller - Update Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to update the blog post." });
  }
}

/**
 * Delete an existing blog post (Author only)
 */
export async function deleteBlog(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized. Missing user context." });
    }

    const { id } = req.params;
    const { uid } = req.user;

    const blogDocRef = doc(db, "blogs", id);
    const blogSnap = await getDoc(blogDocRef);

    if (!blogSnap.exists()) {
      return res.status(404).json({ error: "Blog post to delete does not exist." });
    }

    const blogData = blogSnap.data();

    // Verify ownership
    if (blogData.authorId !== uid) {
      return res.status(403).json({ error: "Access denied. You can only delete your own blog posts." });
    }

    await deleteDoc(blogDocRef);

    return res.status(200).json({
      message: "Blog post deleted successfully",
      id,
    });
  } catch (error: any) {
    console.error("[Blog Controller - Delete Error]:", error);
    return res.status(500).json({ error: error.message || "Failed to delete the blog post." });
  }
}
