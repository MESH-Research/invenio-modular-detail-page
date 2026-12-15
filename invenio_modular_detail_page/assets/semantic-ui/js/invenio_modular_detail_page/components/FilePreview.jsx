import React, { useEffect, useRef, useState } from "react";
import { i18next } from "@translations/invenio_modular_detail_page/i18next";
import { Icon, Label, Placeholder } from "semantic-ui-react";
import { EmbargoMessage } from "./EmbargoMessage";
import { AccessRequestPanel } from "./AccessRequestPanel";
import { FileListDropdownMenu } from "./FileList.jsx";
import { getFileTypeIconName } from "../util";

/** Extensions rendered by the simple-image previewer (iframe hosts an `<img>`). */
const PREVIEW_IMAGE_EXTENSIONS = new Set(["jpg", "jpeg", "png", "gif", "webp"]);

/** Audio extensions that use the short Video.js player (capped by CSS max-height). */
const PREVIEW_AUDIO_EXTENSIONS = new Set(["mp3", "wav", "aac", "ogg", "flac"]);

/** Video extensions previewed with Video.js (full-height player). */
const PREVIEW_VIDEO_EXTENSIONS = new Set(["mp4", "webm"]);

/**
 * Size a same-origin preview iframe to its simple-image content.
 *
 * Iframes with CSS `height: auto` collapse to the browser default (~150px);
 * measure the loaded image (or document) and set an explicit pixel height.
 *
 * @param {HTMLIFrameElement} iframe
 * @returns {(() => void) | undefined} Cleanup for pending image load listeners.
 */
function sizeIframeToPreviewImage(iframe) {
  let doc;
  try {
    doc = iframe.contentDocument || iframe.contentWindow?.document;
  } catch {
    return undefined;
  }
  if (!doc) {
    return undefined;
  }

  const img = doc.querySelector("img.previewer-simple-image, img");
  if (!img) {
    return undefined;
  }

  const applyHeight = () => {
    const measured = Math.ceil(
      Math.max(
        img.getBoundingClientRect().height,
        img.offsetHeight,
        doc.documentElement?.scrollHeight || 0,
        doc.body?.scrollHeight || 0
      )
    );
    if (measured > 0) {
      iframe.style.height = `${measured}px`;
    }
  };

  if (img.complete && img.naturalHeight > 0) {
    applyHeight();
    return undefined;
  }

  img.addEventListener("load", applyHeight);
  return () => img.removeEventListener("load", applyHeight);
}

/**
 * Replace Video.js's stock error UI with a short message and download link.
 *
 * Safari often reports MEDIA_ERR_SRC_NOT_SUPPORTED for MP4 when the signed
 * object URL serves `application/octet-stream`; the stock "format not
 * supported" copy is misleading.
 *
 * @param {Document} doc Preview iframe document
 * @param {object} options
 * @param {string} [options.downloadUrl]
 * @param {string} options.message
 * @param {string} options.downloadLabel
 */
function replaceVideoJsErrorWithFallback(doc, { downloadUrl, message, downloadLabel }) {
  if (doc.getElementById("kcworks-preview-media-fallback")) {
    return;
  }

  const playerEl = doc.querySelector(".video-js");
  if (playerEl) {
    playerEl.style.display = "none";
  }

  const panel = doc.createElement("div");
  panel.id = "kcworks-preview-media-fallback";
  panel.setAttribute("role", "alert");
  panel.style.cssText = "padding:1.5rem 1rem;text-align:center;font-family:inherit;color:#1b1c1d;";

  const text = doc.createElement("p");
  text.textContent = message;
  text.style.cssText = "margin:0 0 1rem;font-size:1rem;";
  panel.appendChild(text);

  if (downloadUrl) {
    const link = doc.createElement("a");
    link.href = downloadUrl;
    link.textContent = downloadLabel;
    link.className = "ui primary button";
    link.setAttribute("download", "");
    panel.appendChild(link);
  }

  const mount = doc.querySelector(".preview-container, body") || doc.body;
  mount.appendChild(panel);
}

/**
 * React when Video.js / media loading fails inside a preview iframe.
 *
 * Audio: lift the short-player max-height so any error chrome is readable.
 * Video: hide Video.js's misleading format error and show a download CTA.
 *
 * @param {HTMLIFrameElement} iframe
 * @param {object} [options]
 * @param {string} [options.downloadUrl]
 * @param {boolean} [options.replaceMessage]
 * @returns {(() => void) | undefined} Cleanup for listeners / observers.
 */
function handleMediaPreviewError(iframe, { downloadUrl, replaceMessage = false } = {}) {
  let doc;
  try {
    doc = iframe.contentDocument || iframe.contentWindow?.document;
  } catch {
    return undefined;
  }
  if (!doc) {
    return undefined;
  }

  const applyFallback = () => {
    if (replaceMessage) {
      replaceVideoJsErrorWithFallback(doc, {
        downloadUrl,
        message: i18next.t("Preview couldn't be played in this browser."),
        downloadLabel: i18next.t("Download"),
      });
    }
    iframe.classList.add("preview-media-error");
    iframe.style.maxHeight = "none";
    const measured = Math.ceil(
      Math.max(
        doc.documentElement?.scrollHeight || 0,
        doc.body?.scrollHeight || 0,
        replaceMessage ? 160 : 220
      )
    );
    iframe.style.height = `${measured}px`;
  };

  const cleanups = [];

  const media = doc.querySelector("audio, video");
  if (media) {
    const onMediaError = () => applyFallback();
    media.addEventListener("error", onMediaError);
    cleanups.push(() => media.removeEventListener("error", onMediaError));
    // Already failed before we attached (e.g. CSP block on first request).
    if (media.error) {
      applyFallback();
    }
  }

  const playerEl = doc.querySelector(".video-js");
  if (playerEl) {
    if (playerEl.classList.contains("vjs-error")) {
      applyFallback();
    }
    const observer = new MutationObserver(() => {
      if (playerEl.classList.contains("vjs-error")) {
        applyFallback();
      }
    });
    observer.observe(playerEl, { attributes: true, attributeFilter: ["class"] });
    cleanups.push(() => observer.disconnect());
  }

  return cleanups.length ? () => cleanups.forEach((fn) => fn()) : undefined;
}

/** Component for previewing selected record files.
 *
 * Used on the files tab as well as for the main content tab preview.
 *
 * When `lazyMount` is true (default for the Files tab `FilesPreview` section),
 * the iframe is not created until that tab is selected once, then kept mounted
 * so returning to the tab does not re-fetch. Content-tab preview mounts eagerly.
 *
 * @param props
 */
const FilePreview = ({
  activePreviewFile,
  activeTab,
  defaultPreviewFile,
  files,
  fileTabIndex,
  hasFiles,
  hasPreviewableFiles,
  isPreview,
  lazyMount,
  permissions,
  previewableExtensions,
  previewFileUrl,
  record,
  section,
  setActivePreviewFile,
  setActiveTab,
  totalFileSize,
  useDynamicPreview = true,
}) => {
  const isFilesTabPreview = section === "FilesPreview";
  const shouldLazyMount = lazyMount ?? isFilesTabPreview;
  const [iframeReady, setIframeReady] = useState(!shouldLazyMount);
  const [loading, setLoading] = useState(true);
  const previewUrlFlag = isPreview ? "preview=1" : "";
  const fileToShow =
    useDynamicPreview && !!activePreviewFile
      ? activePreviewFile
      : !!defaultPreviewFile
        ? defaultPreviewFile
        : files?.[0];
  // URL-encode filename for path segment - Flask's <path:filename> will decode it back
  const encodedFilename = fileToShow?.key ? encodeURIComponent(fileToShow.key) : "";
  const baseUrl = previewFileUrl ? previewFileUrl.replace("xxxx", encodedFilename) : "";
  // Only append preview flag if it exists, using & if URL already has query params
  const previewUrl = baseUrl
    ? previewUrlFlag
      ? `${baseUrl}${baseUrl.includes("?") ? "&" : "?"}${previewUrlFlag}`
      : baseUrl
    : "";
  const fileExtension = !!hasPreviewableFiles
    ? fileToShow?.key?.split(".").pop()?.toLowerCase()
    : "no-preview";
  const currentIsPreviewable = previewableExtensions?.includes(fileExtension);
  const previewDomId = isFilesTabPreview ? "preview-iframe-files" : "preview-iframe";
  const sectionDomId = isFilesTabPreview ? "record-file-preview-files" : "record-file-preview";

  useEffect(() => {
    if (!shouldLazyMount || iframeReady) {
      return;
    }
    if (activeTab === fileTabIndex) {
      setIframeReady(true);
    }
  }, [shouldLazyMount, iframeReady, activeTab, fileTabIndex]);

  const iFrameRef = useRef(null);
  useEffect(() => {
    if (!iframeReady) {
      return;
    }
    setLoading(true);
    const iframe = iFrameRef.current;
    if (!iframe) {
      return;
    }
    // Clear prior image / media-error sizing when switching files / preview URLs.
    iframe.style.height = "";
    iframe.style.maxHeight = "";
    iframe.classList.remove("preview-media-error");
    let removeContentListeners;
    const downloadUrl = fileToShow?.links?.content;
    const onLoad = () => {
      setLoading(false);
      if (PREVIEW_IMAGE_EXTENSIONS.has(fileExtension)) {
        removeContentListeners = sizeIframeToPreviewImage(iframe);
      } else if (PREVIEW_AUDIO_EXTENSIONS.has(fileExtension)) {
        removeContentListeners = handleMediaPreviewError(iframe);
      } else if (PREVIEW_VIDEO_EXTENSIONS.has(fileExtension)) {
        removeContentListeners = handleMediaPreviewError(iframe, {
          downloadUrl,
          replaceMessage: true,
        });
      }
    };
    iframe.addEventListener("load", onLoad);
    return () => {
      iframe.removeEventListener("load", onLoad);
      removeContentListeners?.();
    };
  }, [previewUrl, iframeReady, fileExtension, fileToShow?.links?.content]);

  const handleMenuItemClick = (e, { value }) => {
    e.preventDefault();
    const previewFile = files.find((f) => f.key === value);
    if (previewFile) {
      setActivePreviewFile(previewFile);
    }
  };

  const renderPreviewItemContent = ({ key }) => {
    const extension = key?.split(".").pop()?.toLowerCase();
    const isPreviewable = previewableExtensions?.includes(extension);

    return (
      <>
        {!isPreviewable && (
          <Label size="mini" basic className="right floated">
            {i18next.t("No preview")}
          </Label>
        )}
        <Icon name={getFileTypeIconName(key)} />
        <span className="breakable-text">{key}</span>
      </>
    );
  };

  return (
    <>
      {!permissions?.can_read_files && hasFiles ? (
        record?.access_state?.is_embargoed ? (
          <AccessRequestPanel />
        ) : (
          <EmbargoMessage record={record}>
            <AccessRequestPanel />
          </EmbargoMessage>
        )
      ) : null}
      {!!hasFiles && permissions.can_read_files && (
        <section id={sectionDomId} aria-label={i18next.t("File preview")} className="rel-mt-1">
          {!!hasPreviewableFiles && files.length > 1 && (
            <FileListDropdownMenu
              icon="dropdown"
              files={files}
              fileTabIndex={fileTabIndex}
              handleItemClick={handleMenuItemClick}
              id={`${sectionDomId}-menu`}
              record={record}
              previewUrlFlag={previewUrlFlag}
              renderItemContent={renderPreviewItemContent}
              setActiveTab={setActiveTab}
              downloadFileUrl={null}
              text="Select a file to view"
              totalFileSize={totalFileSize}
              asButton={true}
              asLabeled={false}
              asFluid={true}
              asItem={false}
              pointing="top"
              includeArchiveItem={false}
              includeDetailsDivider={true}
              classnames="top attached basic small"
            />
          )}
          {iframeReady && (
            <>
              {!!loading && (
                <>
                  <div className="placeholder-header-bar" />
                  <Placeholder fluid>
                    {[...Array(8).keys()].map((e) => (
                      <Placeholder.Paragraph key={e}>
                        {[...Array(8).keys()].map((e) => (
                          <Placeholder.Line key={e} />
                        ))}
                        <Placeholder.Line />
                      </Placeholder.Paragraph>
                    ))}
                  </Placeholder>
                </>
              )}
              <iframe
                title={i18next.t("Preview")}
                className={`preview-iframe ${fileExtension} ${!currentIsPreviewable ? "no-preview" : ""} ${
                  loading ? "hidden" : ""
                }`}
                id={previewDomId}
                ref={iFrameRef}
                name={isFilesTabPreview ? `${record.id}-files` : record.id}
                src={previewUrl}
                width="100%"
                // height="800"
              ></iframe>
            </>
          )}
        </section>
      )}
    </>
  );
};

export { FilePreview };
