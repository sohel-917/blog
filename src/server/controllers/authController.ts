import { Request, Response } from "express";
import { collection, query, where, getDocs, doc, setDoc, getDoc } from "firebase/firestore";
import { db } from "../firebase/config";
import { hashPassword, verifyPassword, generateToken } from "../utils/auth";
import { AuthenticatedRequest } from "../middleware/authMiddleware";

/**
 * Handle user registration
 */
export async function register(req: Request, res: Response) {
  try {
    const { email, password, displayName, bio, avatarUrl } = req.body;

    // Normalize email to lowercase
    const normalizedEmail = email.toLowerCase().trim();

    // Check if the user already exists
    const usersRef = collection(db, "users");
    const emailQuery = query(usersRef, where("email", "==", normalizedEmail));
    const querySnapshot = await getDocs(emailQuery);

    if (!querySnapshot.empty) {
      return res.status(400).json({ error: "Email is already registered on this platform." });
    }

    // Generate a new document reference with an auto ID
    const newUserRef = doc(collection(db, "users"));
    const uid = newUserRef.id;

    // Hash password and compile record
    const hashedPassword = hashPassword(password);
    const userProfile = {
      uid,
      email: normalizedEmail,
      password: hashedPassword,
      displayName: displayName.trim(),
      bio: bio ? bio.trim() : "",
      avatarUrl: avatarUrl ? avatarUrl.trim() : "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Store profile in Firestore
    await setDoc(newUserRef, userProfile);

    // Generate JWT access token
    const token = generateToken({ uid, email: normalizedEmail, displayName: userProfile.displayName });

    // Respond withholding password hashes
    const { password: _, ...safeProfile } = userProfile;
    return res.status(201).json({
      message: "Registration successful",
      token,
      user: safeProfile,
    });
  } catch (error: any) {
    console.error("[Auth Controller - Register Error]:", error);
    return res.status(500).json({ error: error.message || "An unexpected error occurred during registration." });
  }
}

/**
 * Handle user login
 */
export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    // Query user by email
    const usersRef = collection(db, "users");
    const emailQuery = query(usersRef, where("email", "==", normalizedEmail));
    const querySnapshot = await getDocs(emailQuery);

    if (querySnapshot.empty) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    // Process user doc
    const userDocRef = querySnapshot.docs[0];
    const userData = userDocRef.data();

    // Verify password match
    const isMatched = verifyPassword(password, userData.password);
    if (!isMatched) {
      return res.status(401).json({ error: "Invalid email or password." });
    }

    // Generate JWT
    const token = generateToken({
      uid: userData.uid,
      email: userData.email,
      displayName: userData.displayName,
    });

    const { password: _, ...safeProfile } = userData;
    return res.status(200).json({
      message: "Login successful",
      token,
      user: safeProfile,
    });
  } catch (error: any) {
    console.error("[Auth Controller - Login Error]:", error);
    return res.status(500).json({ error: error.message || "An unexpected error occurred during login." });
  }
}

/**
 * Retrieve personal authenticated user profile
 */
export async function getProfile(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) {
      return res.status(401).json({ error: "Unauthorized. Missing user context." });
    }

    const { uid } = req.user;
    const usersRef = collection(db, "users");
    const q = query(usersRef, where("uid", "==", uid));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return res.status(404).json({ error: "User profile not found." });
    }

    const userData = querySnapshot.docs[0].data();
    const { password: _, ...safeProfile } = userData;

    return res.status(200).json({
      user: safeProfile,
    });
  } catch (error: any) {
    console.error("[Auth Controller - Profile Error]:", error);
    return res.status(500).json({ error: error.message || "An unexpected error occurred retrieving the profile." });
  }
}
