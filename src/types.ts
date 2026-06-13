export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  bio?: string;
  role?: "admin" | "user";
  createdAt: any; // Firestore Timestamp
}

export interface BlogPost {
  id: string;
  title: string;
  description?: string;
  content: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  category: string;
  tags: string[];
  coverImage?: string;
  likesCount: number;
  commentsCount: number;
  createdAt: any; // Firestore Timestamp
  updatedAt: any; // Firestore Timestamp
}

export interface PostComment {
  id: string;
  postId: string;
  authorId: string;
  authorName: string;
  authorPhoto?: string;
  content: string;
  createdAt: any; // Firestore Timestamp
}

export interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
}
