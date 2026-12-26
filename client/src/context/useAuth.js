import { useCallback, useEffect, useState } from "react";
import { toast } from "react-hot-toast";
import api from "../config/api";
import { showError } from "./showError";

// The logged-in user, and everything that logs them in or out
export const useAuth = () => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  // Tells a chosen logout apart from an expired session
  const [didLogOut, setDidLogOut] = useState(false);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.get("/api/auth/me");
      setUser(data.user);
    } catch {
      // Stay logged in: the interceptor below handles an ended session
    }
  }, []);

  // Go back to the login page when the session has ended
  useEffect(() => {
    const id = api.interceptors.response.use(undefined, (error) => {
      if (error.response?.status === 401) setUser(null);
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(id);
  }, []);

  useEffect(() => {
    refreshUser().finally(() => setIsLoading(false));
  }, [refreshUser]);

  const startSession = async (path, body, successMessage, errorMessage) => {
    try {
      const { data } = await api.post(path, body);
      setUser(data.user);
      setDidLogOut(false);
      toast.success(successMessage);
    } catch (error) {
      showError(error, errorMessage);
    }
  };

  const login = (email, password) =>
    startSession(
      "/api/auth/login",
      { email, password },
      "Welcome back!",
      "Failed to login",
    );

  const register = (name, email, password) =>
    startSession(
      "/api/auth/register",
      { name, email, password },
      "Account created successfully!",
      "Failed to create account",
    );

  const logout = async () => {
    try {
      await api.post("/api/auth/logout");
      setUser(null);
      setDidLogOut(true);
      toast.success("Logged out successfully");
    } catch (error) {
      showError(error, "Failed to logout");
    }
  };

  // The window that asks for the password shows the errors
  const deleteAccount = async (confirmation) => {
    await api.post("/api/auth/delete-account", confirmation);
    setUser(null);
    setDidLogOut(true);
    toast.success("Your account was deleted");
  };

  return {
    user,
    setUser,
    refreshUser,
    login,
    register,
    logout,
    deleteAccount,
    didLogOut,
    isLoading,
    isAuthenticated: !!user,
  };
};
