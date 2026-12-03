/**
 * Public supplier registration (answering an EOI before having an account).
 *
 * The registration wizard is shared with AHNi staff. When no one is logged in, its
 * vendor calls go to the public registration API instead, which hands back a private
 * token for that one registration; the token is kept for this browser tab only.
 */
import AxiosWithoutToken from "@/constants/api_management/MyHttpHelper";

const BASE = "public/vendor-application/";
const TOKEN_KEY = "supplier_registration_token";

/** The link in a "documents needed" email carries the registration token (?token=...). */
export const adoptTokenFromUrl = () => {
  if (typeof window === "undefined") return;
  const token = new URLSearchParams(window.location.search).get("token");
  if (token) sessionStorage.setItem(TOKEN_KEY, token);
};

export const isPublicRegistration = (): boolean =>
  typeof window !== "undefined" && !localStorage.getItem("token");

const tokenHeader = () => {
  const token = typeof window !== "undefined" ? sessionStorage.getItem(TOKEN_KEY) : null;
  return token ? { "X-Registration-Token": token } : {};
};

const unwrap = (error: any): never => {
  const message =
    error?.response?.data?.message ||
    error?.response?.data?.detail ||
    error?.message ||
    "Something went wrong. Please try again.";
  throw new Error(message);
};

export const publicVendorRegistration = {
  async create(details: any) {
    try {
      const { data } = await AxiosWithoutToken.post(BASE, details);
      if (data?.registration_token) sessionStorage.setItem(TOKEN_KEY, data.registration_token);
      return data;
    } catch (error) {
      return unwrap(error);
    }
  },
  async get(id: string) {
    try {
      const { data } = await AxiosWithoutToken.get(`${BASE}${id}/`, { headers: tokenHeader() });
      return data;
    } catch (error) {
      return unwrap(error);
    }
  },
  async update(id: string, details: any) {
    try {
      const { data } = await AxiosWithoutToken.patch(`${BASE}${id}/`, details, { headers: tokenHeader() });
      return data;
    } catch (error) {
      return unwrap(error);
    }
  },
  async uploadDocument(details: FormData) {
    const vendorId = String(details.get("vendor") || "");
    try {
      const { data } = await AxiosWithoutToken.post(`${BASE}${vendorId}/documents/`, details, {
        headers: { ...tokenHeader(), "Content-Type": "multipart/form-data" },
      });
      return data;
    } catch (error) {
      return unwrap(error);
    }
  },
  /** Final step: record the attestation; the server emails the supplier and alerts procurement. */
  async submit(id: string, attestation: any) {
    try {
      const { data } = await AxiosWithoutToken.post(`${BASE}${id}/submit/`, attestation, { headers: tokenHeader() });
      return data;
    } catch (error) {
      return unwrap(error);
    }
  },
  finish() {
    sessionStorage.removeItem(TOKEN_KEY);
  },
};
