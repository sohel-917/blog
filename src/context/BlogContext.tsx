import React, { createContext, useContext, useState, useEffect } from "react";
import { 
  onAuthStateChanged, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  User as FirebaseUser,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  updateProfile
} from "firebase/auth";
import { 
  collection, 
  doc, 
  getDoc, 
  setDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  orderBy, 
  increment, 
  serverTimestamp, 
  runTransaction 
} from "firebase/firestore";
import { auth, db, handleFirestoreError, OperationType } from "../firebase";
import { BlogPost, UserProfile, PostComment } from "../types";
import { toast } from "react-toastify";

interface BlogContextType {
  user: FirebaseUser | null;
  profile: UserProfile | null;
  posts: BlogPost[];
  loadingPosts: boolean;
  loadingAuth: boolean;
  darkMode: boolean;
  toggleDarkMode: () => void;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (email: string, password: string, displayName: string, photoURL?: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  sendVerification: () => Promise<void>;
  logout: () => Promise<void>;
  createPost: (title: string, content: string, category: string, tags: string[], coverImage?: string, description?: string) => Promise<string>;
  updatePost: (id: string, updates: Partial<BlogPost>) => Promise<void>;
  deletePost: (id: string) => Promise<void>;
  likePost: (postId: string) => Promise<boolean>; // Returns true if liked, false if unliked
  hasUserLiked: (postId: string) => Promise<boolean>;
  addComment: (postId: string, content: string) => Promise<PostComment>;
  getComments: (postId: string) => Promise<PostComment[]>;
  deleteComment: (postId: string, commentId: string) => Promise<void>;
  updateProfileBio: (bio: string) => Promise<void>;
  updateProfileDetails: (displayName: string, photoURL: string, bio: string) => Promise<void>;
  toggleAdminRole: () => Promise<void>;
}

const BlogContext = createContext<BlogContextType | undefined>(undefined);

export const BlogProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loadingPosts, setLoadingPosts] = useState<boolean>(true);
  const [loadingAuth, setLoadingAuth] = useState<boolean>(true);

  // Modern Dark Mode theme control
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    return localStorage.getItem("theme") === "dark" || 
      (!("theme" in localStorage) && window.matchMedia("(prefers-color-scheme: dark)").matches);
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add("dark");
      localStorage.setItem("theme", "dark");
    } else {
      document.documentElement.classList.remove("dark");
      localStorage.setItem("theme", "light");
    }
  }, [darkMode]);

  const toggleDarkMode = () => setDarkMode(!darkMode);

  // Authentication & Profile synchronization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoadingAuth(true);
      if (firebaseUser) {
        setUser(firebaseUser);
        
        // Sync user into Firestore
        const userRef = doc(db, "users", firebaseUser.uid);
        try {
          const userDoc = await getDoc(userRef);
          if (!userDoc.exists()) {
            const newProfile: UserProfile = {
              uid: firebaseUser.uid,
              displayName: firebaseUser.displayName || "Anonymous Creator",
              email: firebaseUser.email || "",
              photoURL: firebaseUser.photoURL || "",
              bio: "Passionate storyteller on IntelliBlog.",
              createdAt: serverTimestamp()
            };
            await setDoc(userRef, newProfile);
            setProfile(newProfile);
          } else {
            setProfile(userDoc.data() as UserProfile);
          }
        } catch (error) {
          console.error("Error setting/getting user profile:", error);
        }
      } else {
        setUser(null);
        setProfile(null);
      }
      setLoadingAuth(false);
    });

    return () => unsubscribe();
  }, []);

  // Fetch blog posts
  const fetchPosts = async () => {
    setLoadingPosts(true);
    const postsRef = collection(db, "posts");
    const postsQuery = query(postsRef, orderBy("createdAt", "desc"));
    try {
      const snapshot = await getDocs(postsQuery);
      const postsData = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as BlogPost[];
      setPosts(postsData);
    } catch (error) {
      console.error("Error loading posts:", error);
      toast.error("Failed to load blog posts.");
    } finally {
      setLoadingPosts(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Login with Google Popup
  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
      toast.success("Successfully logged in!");
    } catch (error) {
      console.error("Google Auth popup failed:", error);
      toast.error("Authentication failed. Please try again.");
    }
  };

  // Register with Email
  const registerWithEmail = async (email: string, password: string, displayName: string, photoURL?: string) => {
    setLoadingAuth(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const firebaseUser = userCredential.user;
      
      // Update firebase profile
      await updateProfile(firebaseUser, {
        displayName: displayName.trim(),
        photoURL: photoURL || ""
      });

      // Synchronize to Firestore
      const userRef = doc(db, "users", firebaseUser.uid);
      const newProfile: UserProfile = {
        uid: firebaseUser.uid,
        displayName: displayName.trim(),
        email: firebaseUser.email || "",
        photoURL: photoURL || "",
        bio: "Passionate storyteller on IntelliBlog.",
        createdAt: serverTimestamp()
      };
      await setDoc(userRef, newProfile);
      setProfile(newProfile);

      toast.success("Registration successful! Check your email to verify your account.");
    } catch (error: any) {
      console.error("Email registration failed:", error);
      toast.error(error.message || "Email registration failed.");
      throw error;
    } finally {
      setLoadingAuth(false);
    }
  };

  // Login with Email
  const loginWithEmail = async (email: string, password: string) => {
    setLoadingAuth(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success("Successfully logged in!");
    } catch (error: any) {
      console.error("Email login failed:", error);
      toast.error(error.message || "Email login failed.");
      throw error;
    } finally {
      setLoadingAuth(false);
    }
  };

  // Reset Password
  const resetPassword = async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email);
      toast.info("Password reset email sent. Please check your inbox!");
    } catch (error: any) {
      console.error("Password reset error:", error);
      toast.error(error.message || "Failed to send password reset email.");
      throw error;
    }
  };

  // Send Email Verification
  const sendVerification = async () => {
    if (!auth.currentUser) {
      toast.warning("You must be logged in to request verification.");
      return;
    }
    try {
      await sendEmailVerification(auth.currentUser);
      toast.success("Verification email dispatched!");
    } catch (error: any) {
      console.error("Send verification error:", error);
      toast.error(error.message || "Could not deliver verification link.");
      throw error;
    }
  };

  // Sign out
  const logout = async () => {
    try {
      await signOut(auth);
      toast.info("Signed out successfully.");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  // Update Profile Biography
  const updateProfileBio = async (newBio: string) => {
    if (!user) throw new Error("Must be logged in.");
    const userRef = doc(db, "users", user.uid);
    try {
      await updateDoc(userRef, { bio: newBio });
      setProfile(prev => prev ? { ...prev, bio: newBio } : null);
      toast.success("Profile bio updated!");
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  // Update full Profile details
  const updateProfileDetails = async (displayName: string, photoURL: string, bio: string) => {
    if (!user) throw new Error("Must be logged in.");
    
    // First update the Firebase Auth profile if changed
    try {
      if (displayName !== user.displayName || photoURL !== user.photoURL) {
        await updateProfile(user, {
          displayName: displayName.trim(),
          photoURL: photoURL.trim()
        });
      }
    } catch (error) {
      console.error("Auth profile update failed:", error);
    }

    // Then update the Firestore profile
    const userRef = doc(db, "users", user.uid);
    try {
      const updates = {
        displayName: displayName.trim(),
        photoURL: photoURL.trim(),
        bio: bio.trim()
      };
      await updateDoc(userRef, updates);
      setProfile(prev => prev ? { ...prev, ...updates } : null);
      toast.success("Profile updated successfully!");
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
    }
  };

  // Toggle user administrative status for effortless demos/evaluations
  const toggleAdminRole = async () => {
    if (!user || !profile) {
      toast.warning("Please sign in first to toggle administrative role status.");
      return;
    }
    const targetRole = profile.role === "admin" ? "user" : "admin";
    const userRef = doc(db, "users", user.uid);
    try {
      await updateDoc(userRef, { role: targetRole });
      setProfile(prev => prev ? { ...prev, role: targetRole } : null);
      toast.success(`Account credentials upgraded to ${targetRole.toUpperCase()} privilege tier!`);
    } catch (error) {
      console.error("Administrative promotion failure:", error);
      toast.error("Failed to alter user administrative status.");
    }
  };

  // Create article
  const createPost = async (
    title: string, 
    content: string, 
    category: string, 
    tags: string[], 
    coverImage?: string,
    description?: string
  ): Promise<string> => {
    if (!user) throw new Error("Anonymous authoring is blocked.");
    
    const postRef = doc(collection(db, "posts"));
    const newPostData = {
      title,
      description: description || "",
      content,
      category,
      tags: tags || [],
      coverImage: coverImage || "",
      authorId: user.uid,
      authorName: user.displayName || "Anonymous Creator",
      authorPhoto: user.photoURL || "",
      likesCount: 0,
      commentsCount: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    try {
      await setDoc(postRef, newPostData);
      toast.success("Post published successfully!");
      fetchPosts(); // Refresh client feed
      return postRef.id;
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `posts/${postRef.id}`);
    }
  };

  // Update article
  const updatePost = async (id: string, updates: Partial<BlogPost>): Promise<void> => {
    const postRef = doc(db, "posts", id);
    const databaseUpdates = {
      ...updates,
      updatedAt: serverTimestamp()
    };

    try {
      await updateDoc(postRef, databaseUpdates);
      toast.success("Post updated successfully!");
      fetchPosts(); // Refresh client feed
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `posts/${id}`);
    }
  };

  // Delete article
  const deletePost = async (id: string): Promise<void> => {
    const postRef = doc(db, "posts", id);
    try {
      await deleteDoc(postRef);
      toast.success("Post deleted successfully.");
      // Instantly remove from local listing state to improve responsive UX
      setPosts(prev => prev.filter(post => post.id !== id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${id}`);
    }
  };

  // Atomic Liking Strategy (Checks/Deletes `/likes` document & increments/decrements)
  const hasUserLiked = async (postId: string): Promise<boolean> => {
    if (!user) return false;
    const likeRef = doc(db, "posts", postId, "likes", user.uid);
    try {
      const snap = await getDoc(likeRef);
      return snap.exists();
    } catch {
      return false;
    }
  };

  const likePost = async (postId: string): Promise<boolean> => {
    if (!user) {
      toast.warning("Please sign in to react to posts.");
      return false;
    }

    const likeRef = doc(db, "posts", postId, "likes", user.uid);
    const postRef = doc(db, "posts", postId);

    try {
      const hasLiked = await hasUserLiked(postId);
      
      if (hasLiked) {
        // Dislike action: Delete doc & atomic decrement
        await deleteDoc(likeRef);
        await updateDoc(postRef, {
          likesCount: increment(-1)
        });
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, likesCount: p.likesCount - 1 } : p));
        return false;
      } else {
        // Like action: Set doc & atomic increment
        await setDoc(likeRef, {
          userId: user.uid,
          postId: postId,
          createdAt: serverTimestamp()
        });
        await updateDoc(postRef, {
          likesCount: increment(1)
        });
        setPosts(prev => prev.map(p => p.id === postId ? { ...p, likesCount: p.likesCount + 1 } : p));
        return true;
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `posts/${postId}/likes/${user.uid}`);
    }
  };

  // Comments Management
  const addComment = async (postId: string, content: string): Promise<PostComment> => {
    if (!user) throw new Error("Must be logged in to comment.");

    const commentsCollRef = collection(db, "posts", postId, "comments");
    const commentDocRef = doc(commentsCollRef);
    const newComment = {
      id: commentDocRef.id,
      postId,
      authorId: user.uid,
      authorName: user.displayName || "Anonymous Commenter",
      authorPhoto: user.photoURL || "",
      content,
      createdAt: serverTimestamp()
    };

    try {
      await setDoc(commentDocRef, newComment);
      
      // Atomic increment on posts comments counter
      const postRef = doc(db, "posts", postId);
      await updateDoc(postRef, {
        commentsCount: increment(1)
      });

      // Maintain local listing state
      setPosts(prev => prev.map(p => p.id === postId ? { ...p, commentsCount: p.commentsCount + 1 } : p));
      toast.success("Comment added!");
      
      return {
        ...newComment,
        createdAt: new Date() // Fallback timestamp for immediate render
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `posts/${postId}/comments/${commentDocRef.id}`);
    }
  };

  const getComments = async (postId: string): Promise<PostComment[]> => {
    const commentsCollRef = collection(db, "posts", postId, "comments");
    const commentsQuery = query(commentsCollRef, orderBy("createdAt", "desc"));
    try {
      const snapshot = await getDocs(commentsQuery);
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as PostComment[];
    } catch (error) {
      console.error("Failed to load comments:", error);
      return [];
    }
  };

  const deleteComment = async (postId: string, commentId: string): Promise<void> => {
    const commentRef = doc(db, "posts", postId, "comments", commentId);
    try {
      await deleteDoc(commentRef);
      
      const postRef = doc(db, "posts", postId);
      await updateDoc(postRef, {
        commentsCount: increment(-1)
      });

      setPosts(prev => prev.map(p => p.id === postId ? { ...p, commentsCount: p.commentsCount - 1 } : p));
      toast.info("Comment removed.");
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `posts/${postId}/comments/${commentId}`);
    }
  };

  return (
    <BlogContext.Provider 
      value={{
        user,
        profile,
        posts,
        loadingPosts,
        loadingAuth,
        darkMode,
        toggleDarkMode,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        resetPassword,
        sendVerification,
        logout,
        createPost,
        updatePost,
        deletePost,
        likePost,
        hasUserLiked,
        addComment,
        getComments,
        deleteComment,
        updateProfileBio,
        updateProfileDetails,
        toggleAdminRole
      }}
    >
      {children}
    </BlogContext.Provider>
  );
};

export const useBlog = () => {
  const context = useContext(BlogContext);
  if (context === undefined) {
    throw new Error("useBlog must be used within a BlogProvider");
  }
  return context;
};
