import React, { useContext, useState } from "react";
import { i18next } from "@translations/invenio_modular_detail_page/i18next";
import { Card, Icon, Label, List } from "semantic-ui-react";
import { AffiliationsAccordion } from "./AffiliationsAccordion";
import {
  identifiersList,
  buildCreatibutorsList,
  makeSchemeInfo,
  identifierForUrl,
} from "./CreatibutorsHelper";
import { DetailContext } from "../contexts/DetailContext";

const CreatibutorIcons = ({ creatibutor, schemeInfo, textLabel = false }) => {
  let ids = identifiersList(creatibutor.person_or_org.identifiers);
  console.log("ids", ids);

  return (
    <>
      {!!ids
        ? ids.map(({ scheme, identifier }) => {
            const schemeLabel = schemeInfo[scheme][0];
            const isEmail = scheme.toLowerCase() === "email";
            const linkLabel = isEmail
              ? `${creatibutor.person_or_org.name}'s ${schemeLabel}`
              : `${creatibutor.person_or_org.name}'s ${schemeLabel} ${i18next.t("profile")}`;
            const textLinkLabel = isEmail ? schemeLabel : `${schemeLabel} ${i18next.t("profile")}`;

            return (
              <a
                href={`${schemeInfo[scheme][2]}${identifierForUrl(scheme, identifier)}`}
                className={`no-text-decoration ${scheme}-icon-link identifier-icon-link`}
                key={`${scheme}-${identifier}`}
                aria-label={linkLabel}
              >
                {isEmail ? (
                  <Icon
                    name="mail outline"
                    aria-label={`${creatibutor.person_or_org.name}'s email`}
                    alt={`${creatibutor.person_or_org.name}'s email`}
                    className="mr-5 inline-id-icon"
                  />
                ) : (
                  <img
                    className={`mr-5 inline-id-icon ${scheme}`}
                    src={schemeInfo[scheme][1]}
                    alt={`${schemeLabel} icon`}
                    title={linkLabel}
                  />
                )}
                {!!textLabel ? <span className="mr-5">{textLinkLabel}</span> : null}
              </a>
            );
          })
        : ""}
      {!!ids && creatibutor.person_or_org.type == "organizational" ? <Icon name="group" /> : ""}
    </>
  );
};

const Creatibutor = ({
  creatibutor,
  show_affiliations,
  show_ids = true,
  show_roles,
  schemeInfo,
  metadataField = "creators",
}) => {
  let extra_props = {};
  if (show_affiliations && creatibutor.affiliations) {
    extra_props["data-tooltip"] = creatibutor.affiliations.map((a) => a[1]).join("; ");
  }
  const hasFollowingProfileLinks =
    !!show_ids && identifiersList(creatibutor?.person_or_org?.identifiers).length > 0;
  return (
    <dd className="creatibutor-wrap separated">
      <List.Content as={"span"} className="creatibutor-name">
        <a
          className={`ui creatibutor-link ${hasFollowingProfileLinks ? "mr-10" : "mr-0"}`}
          href={`../search?q=metadata.${metadataField}.person_or_org.name:"${creatibutor.person_or_org.name}"`}
          {...extra_props}
        >
          <span>
            {creatibutor.person_or_org.type === "personal" && creatibutor.person_or_org.family_name
              ? `${creatibutor.person_or_org.given_name} ${creatibutor.person_or_org.family_name}`
              : creatibutor.person_or_org.name}
          </span>
        </a>
      </List.Content>
      {!!show_roles && creatibutor.role && creatibutor.role.title !== "Other" ? (
        <Label className="creatibutor-role">{creatibutor.role.title}</Label>
      ) : (
        ""
      )}
      {hasFollowingProfileLinks && (
        <CreatibutorIcons creatibutor={creatibutor} schemeInfo={schemeInfo} />
      )}
    </dd>
  );
};

const SHORT_LIST_LIMIT = 3;

const CreatibutorsShortList = () => {
  const contextStore = useContext(DetailContext);
  const creators = contextStore.creators;
  const [expanded, setExpanded] = useState(false);

  const show_affiliations = false;
  const show_roles = false;
  const primaryCreatibutors = buildCreatibutorsList(creators?.creators || []);
  const remainingCount = Math.max(0, primaryCreatibutors.length - SHORT_LIST_LIMIT);
  const displayedCreatibutors = expanded
    ? primaryCreatibutors
    : primaryCreatibutors.slice(0, SHORT_LIST_LIMIT);

  const schemeInfo = makeSchemeInfo(
    contextStore.iconsGnd,
    contextStore.iconsKcUsername,
    contextStore.iconsIsni,
    contextStore.iconsOrcid,
    contextStore.iconsRor,
    contextStore.landingUrls
  );

  return contextStore.isPreviewSubmissionRequest ? null : (
    <section
      id="creatibutors-list-section"
      className="ui mb-10 mt-10 sixteen wide mobile twelve wide tablet thirteen wide computer column"
    >
      <dl className="creatibutors" aria-label={i18next.t("Creators list")}>
        {displayedCreatibutors?.length
          ? displayedCreatibutors.map((creator) => (
              <Creatibutor
                creatibutor={creator}
                key={creator.person_or_org.name}
                show_affiliations={show_affiliations}
                show_roles={show_roles}
                schemeInfo={schemeInfo}
                metadataField="creators"
              />
            ))
          : ""}
        {!expanded && remainingCount > 0 && (
          <dd className="creatibutor-wrap separated">
            <List.Content as={"span"} className="creatibutor-name">
              <button
                type="button"
                className="ui button link-button transparent"
                onClick={() => setExpanded(true)}
                aria-expanded="false"
              >
                {remainingCount > 1
                  ? i18next.t("and {{count}} others", {
                      count: remainingCount,
                    })
                  : i18next.t("and {{count}} other", {
                      count: remainingCount,
                    })}
              </button>
            </List.Content>
          </dd>
        )}
        {expanded && remainingCount > 0 && (
          <dd className="creatibutor-wrap separated">
            <List.Content as={"span"} className="creatibutor-name">
              <button
                type="button"
                className="ui button link-button transparent"
                onClick={() => setExpanded(false)}
                aria-expanded="true"
              >
                {i18next.t("Show less")}
              </button>
            </List.Content>
          </dd>
        )}
      </dl>
    </section>
  );
};

const CreatibutorCard = ({
  creator,
  show_affiliations,
  schemeInfo,
  metadataField = "creators",
}) => {
  return (
    <Card fluid className="m-0">
      <Card.Content className="pb-5">
        <Card.Header>
          <Creatibutor
            creatibutor={creator}
            key={creator.person_or_org.name}
            show_affiliations={show_affiliations}
            show_ids={false}
            schemeInfo={schemeInfo}
            metadataField={metadataField}
          />
        </Card.Header>
        <Card.Meta>
          {creator.roles?.length ? (
            <>
              {creator.roles.map((r, idx) => (
                <span key={`role-${r.title}-${idx}`}>
                  {r.title}
                  {idx < creator.roles.length - 1 ? <span>, </span> : null}
                </span>
              ))}
            </>
          ) : (
            !!creator.role && <span>{creator.role.title}</span>
          )}
        </Card.Meta>
        <Card.Description className="mt-0">
          {!!creator.affiliations &&
            show_affiliations &&
            creator.affiliations.map((a) => <small className="creator-affiliation">{a[1]}</small>)}
        </Card.Description>
      </Card.Content>
      {identifiersList(creator.person_or_org?.identifiers).length > 0 && (
        <Card.Content extra className="mt-0 pt-5">
          <CreatibutorIcons creatibutor={creator} schemeInfo={schemeInfo} textLabel={true} />
        </Card.Content>
      )}
    </Card>
  );
};

const Creatibutors = ({
  creators,
  contributors,
  iconsRor,
  iconsOrcid,
  iconsGnd,
  iconsKcUsername,
  iconsIsni,
  landingUrls,
  section,
  subsections,
}) => {
  const show_affiliations = true;
  const primaryCreatibutors = buildCreatibutorsList(creators?.creators || []);
  const secondaryCreatibutors = buildCreatibutorsList(contributors?.contributors || []);
  const schemeInfo = makeSchemeInfo(
    iconsGnd,
    iconsKcUsername,
    iconsIsni,
    iconsOrcid,
    iconsRor,
    landingUrls
  );
  return (
    <div className="">
      {primaryCreatibutors?.map((creator, idx) => (
        <CreatibutorCard
          creator={creator}
          key={`creator-${creator.person_or_org.name}-${idx}`}
          show_affiliations={show_affiliations}
          schemeInfo={schemeInfo}
          metadataField="creators"
        />
      ))}
      {secondaryCreatibutors?.length > 0 && (
        <div className="secondary-creatibutors mt-10">
          {secondaryCreatibutors.map((contributor, idx) => (
            <CreatibutorCard
              creator={contributor}
              key={`contributor-${contributor.person_or_org.name}-${idx}`}
              show_affiliations={show_affiliations}
              schemeInfo={schemeInfo}
              metadataField="contributors"
            />
          ))}
        </div>
      )}
    </div>
  );
};

export { Creatibutors, CreatibutorsShortList };
