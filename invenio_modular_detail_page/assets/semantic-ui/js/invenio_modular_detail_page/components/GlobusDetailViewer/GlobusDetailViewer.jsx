import React from "react";
import { Button, Header, Icon, Loader, Message, Segment } from "semantic-ui-react";
import { FilePreview } from "../FilePreview";
import { useGlobusAccessStatus, GLOBUS_LOADING_STATES } from "./useGlobusAccessStatus";
import { FileTree } from "@templates/custom_fields/remote_collection_components/FileTree";
import { kcworksAuthStartURL } from "@templates/custom_fields/remote_collection_components/common";

/**
 * Detail-page Globus guest collection tree using the viewing user's stored token.
 *
 * @param {object} props
 * @param {object} props.globusCollectionInfo `kcr:remote_data_collection` custom field
 */
const GlobusDetailViewer = ({ globusCollectionInfo, ...filePreviewProps }) => {
  const guestCollectionId = globusCollectionInfo?.guest_collection_id;
  const { status, rootFiles, error, collectionTitle } = useGlobusAccessStatus(guestCollectionId);

  const currentPath = window.location.pathname + window.location.search;
  const connectHref = kcworksAuthStartURL(currentPath);
  const loginHref = `/login?next=${encodeURIComponent(currentPath)}`;

  const connectButton = (
    <Button as="a" href={connectHref} primary>
      Connect Globus
    </Button>
  );

  const loginButton = (
    <Button as="a" href={loginHref} primary>
      Log in to KCWorks
    </Button>
  );

  if (status === GLOBUS_LOADING_STATES.GLOBUS_LOADING) {
    return (
      <div style={{ padding: "40px", textAlign: "center" }}>
        <Loader active inline="centered" content="Loading Globus collection..." />
      </div>
    );
  }

  if (status === GLOBUS_LOADING_STATES.KCWORKS_SESSION_EXPIRED) {
    return (
      <Message info icon style={{ marginBottom: "20px" }}>
        <Icon name="sign in" />
        <Message.Content>
          <Message.Header>KCWorks session expired</Message.Header>
          <p>{"Your KCWorks session has expired. Please sign in again."}</p>
          {loginButton}
        </Message.Content>
      </Message>
    );
  }

  if (status === GLOBUS_LOADING_STATES.GLOBUS_NEED_AUTH) {
    return (
      <Message warning icon style={{ marginBottom: "20px" }}>
        <Icon name="plug" />
        <Message.Content>
          <Message.Header>Connect your Globus account to view these files</Message.Header>
          <p>{"You must re-authorize with Globus to view the contents of this collection."}</p>
          {connectButton}
        </Message.Content>
      </Message>
    );
  }

  if (status === GLOBUS_LOADING_STATES.GLOBUS_NEED_CONSENT) {
    return (
      <Message warning icon style={{ marginBottom: "20px" }}>
        <Icon name="key" />
        <Message.Content>
          <Message.Header>Additional Globus consent required</Message.Header>
          <p>
            {
              "You must re-authorize with your Globus account to confirm you grant KCWorks access to display this collection's data."
            }
          </p>
          {connectButton}
        </Message.Content>
      </Message>
    );
  }

  if (status === GLOBUS_LOADING_STATES.GLOBUS_NO_PERMISSION) {
    return (
      <>
        <Message warning icon style={{ marginBottom: "20px" }}>
          <Icon name="lock" />
          <Message.Content>
            <Message.Header>Permission Denied</Message.Header>
            <p>
              {
                "Your Globus account does not have permission to view this Globus collection. Please contact the collection owner to request access."
              }
            </p>
            <p>
              If you were granted access under a different Globus identity, log out of Globus using
              the web interface and then reconnect to the correct Globus identity here.
            </p>
            {connectButton}
          </Message.Content>
        </Message>
        <FilePreview {...filePreviewProps} useDynamicPreview={false} />
      </>
    );
  }

  if (status === GLOBUS_LOADING_STATES.GLOBUS_ERROR) {
    return (
      <Message negative icon style={{ marginBottom: "20px" }}>
        <Icon name="warning sign" />
        <Message.Content>
          <Message.Header>Could not load Globus collection</Message.Header>
          <p>{"Something when wrong loading the collection contents from Globus."}</p>
        </Message.Content>
      </Message>
    );
  }

  if (status === GLOBUS_LOADING_STATES.GLOBUS_READY) {
    const title = collectionTitle || "Globus guest collection";

    return (
      <div className="globus-details-viewer mt-15">
        <Header as="h4" attached="top">
          <Header.Subheader>Globus guest collection</Header.Subheader>
          {title}
          {guestCollectionId && (
            <Header.Subheader className="inline ml-15">
              <small className="text-muted">{guestCollectionId}</small>
            </Header.Subheader>
          )}
        </Header>
        <Segment attached className="globus-details-segment">
          <FileTree
            initialFiles={rootFiles}
            endpointId={guestCollectionId}
            fieldPath="globus_detail_tree"
            probeDirectories={false}
            allowFolderSelect={false}
            className="mt-0"
          />
        </Segment>
      </div>
    );
  }

  return null;
};

export { GlobusDetailViewer };
