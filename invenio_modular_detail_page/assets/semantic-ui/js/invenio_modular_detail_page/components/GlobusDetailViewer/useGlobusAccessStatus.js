import { useState, useEffect } from "react";
import apiClient from "@js/kcworks/utils/apiClient";

export const GLOBUS_LOADING_STATES = {
  GLOBUS_LOADING: "GLOBUS_LOADING",
  GLOBUS_NEED_AUTH: "GLOBUS_NEED_AUTH",
  GLOBUS_NEED_CONSENT: "GLOBUS_NEED_CONSENT",
  GLOBUS_NO_PERMISSION: "GLOBUS_NO_PERMISSION",
  GLOBUS_READY: "GLOBUS_READY",
  GLOBUS_ERROR: "GLOBUS_ERROR",
  KCWORKS_SESSION_EXPIRED: "KCWORKS_SESSION_EXPIRED",
};

/**
 * Whether a Globus API error body indicates missing data_access consent.
 *
 * @param {unknown} err Axios-style error
 * @returns {boolean}
 */
const isConsentRequired = (err) => {
  const message = err?.response?.data?.message;
  if (typeof message !== "string") {
    return false;
  }
  return message.includes("ConsentRequired");
};

/**
 * Normalize an `ls` payload to an array of entries.
 *
 * @param {unknown} data
 * @returns {object[]}
 */
const asListingArray = (data) => {
  if (Array.isArray(data)) {
    return data;
  }
  if (data && Array.isArray(data.DATA)) {
    return data.DATA;
  }
  return [];
};

/**
 * Map an `ls` failure to a viewer status (auth / permission / error).
 *
 * @param {unknown} err Axios-style error
 * @returns {{ status: string, error: string }}
 */
const statusFromLsError = (err) => {
  const code = err?.response?.data?.code;
  const message = err?.response?.data?.message;

  if (isConsentRequired(err)) {
    return {
      status: GLOBUS_LOADING_STATES.GLOBUS_NEED_CONSENT,
      error:
        message ||
        "You must grant KCWorks additional consent to make requests to Globus on your behalf. Then we can list this collection.",
    };
  }

  if (code === "globus_auth_required") {
    return {
      status: GLOBUS_LOADING_STATES.GLOBUS_NEED_AUTH,
      error: message || "Connect your Globus account to view this collection.",
    };
  }

  if (code === "globus_forbidden" || err?.response?.status === 403) {
    return {
      status: GLOBUS_LOADING_STATES.GLOBUS_NO_PERMISSION,
      error:
        message || "You do not have permission to view the file tree for this Globus collection.",
    };
  }

  if (err?.response?.status === 401 && !code) {
    return {
      status: GLOBUS_LOADING_STATES.KCWORKS_SESSION_EXPIRED,
      error: "Your KCWorks session has expired. Please sign in again.",
    };
  }

  return {
    status: GLOBUS_LOADING_STATES.GLOBUS_ERROR,
    error: message || "Failed to load directory contents from Globus.",
  };
};

/**
 * Load a guest collection root listing with the viewing user's stored Transfer token.
 *
 * Also loads collection metadata (`display_name`) for the detail header. Metadata
 * failures do not block a successful listing.
 *
 * @param {string|undefined|null} guestCollectionId Globus guest collection UUID
 * @returns {{
 *   status: string,
 *   rootFiles: object[],
 *   error: string|null,
 *   collectionTitle: string|null,
 * }}
 */
export const useGlobusAccessStatus = (guestCollectionId) => {
  const [status, setStatus] = useState(GLOBUS_LOADING_STATES.GLOBUS_LOADING);
  const [rootFiles, setRootFiles] = useState([]);
  const [error, setError] = useState(null);
  const [collectionTitle, setCollectionTitle] = useState(null);

  useEffect(() => {
    if (!guestCollectionId) {
      setRootFiles([]);
      setCollectionTitle(null);
      setError("This record has no linked Globus guest collection.");
      setStatus(GLOBUS_LOADING_STATES.GLOBUS_ERROR);
      return;
    }

    let isMounted = true;
    setStatus(GLOBUS_LOADING_STATES.GLOBUS_LOADING);
    setError(null);
    setRootFiles([]);
    setCollectionTitle(null);

    const lsPromise = apiClient.get(`/api/globus/ls/${guestCollectionId}`, {
      params: { path: "/" },
    });
    const metaPromise = apiClient
      .get(`/api/globus/endpoint/${guestCollectionId}`)
      .catch(() => null);

    Promise.all([lsPromise, metaPromise])
      .then(([lsResponse, metaResponse]) => {
        if (!isMounted) {
          return;
        }
        setRootFiles(asListingArray(lsResponse.data));
        console.log("dataResponse", lsResponse);
        console.log("metaResponse", metaResponse);
        const title = metaResponse?.data?.display_name;
        console.log("title", title);
        setCollectionTitle(typeof title === "string" && title ? title : null);
        setStatus(GLOBUS_LOADING_STATES.GLOBUS_READY);
      })
      .catch((err) => {
        if (!isMounted) {
          return;
        }
        const mapped = statusFromLsError(err);
        setError(mapped.error);
        setStatus(mapped.status);
      });

    return () => {
      isMounted = false;
    };
  }, [guestCollectionId]);

  return { status, rootFiles, error, collectionTitle };
};
