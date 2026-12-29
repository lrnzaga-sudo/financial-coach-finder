import { useSyncExternalStore } from "react";
import * as auth from "../services/authService.js";

export function useAuth() {
  const { user } = useSyncExternalStore(auth.subscribe, auth.getSnapshot, auth.getSnapshot);
  return {
    user,
    isAuthenticated: Boolean(user),
    isAdmin: user?.role === "admin",
    signUp: auth.signUp,
    logIn: auth.logIn,
    adminLogIn: auth.adminLogIn,
    updateAvatar: auth.updateAvatar,
    googleSignIn: auth.googleSignIn,
    logOut: auth.logOut,
    updateProfile: auth.updateProfile,
    deleteAccount: auth.deleteAccount,
  };
}
