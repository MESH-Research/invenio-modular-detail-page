import React, { useCallback, useRef, useState } from "react";
import { i18next } from "@translations/invenio_modular_detail_page/i18next";
import { Accordion, Button, Icon, Popup } from "semantic-ui-react";
import { Creatibutors } from "./Creatibutors";
import { Doi } from "../components/Doi";
import { groupObjectsBy, toPidUrl } from "../util";
import { getThesisFieldValue, THESIS_DETAIL_FIELD_LABELS } from "../util/thesisDetails";
import { resolveFamilySubsections } from "../util/detailDisplayFamilies";
import { imprintDisplayForRecord } from "../util/imprintDisplay";
import { useMeasuredHeightAnimation } from "../util/useMeasuredHeightAnimation";
import { Analytics } from "./Analytics";

/**
 * Heuristic: treat a `metadata.sizes` string as a duration value.
 *
 * Matches common deposit placeholders such as `30 min` as well as longer
 * unit words. Used when the resource type is not an audiovisual family type.
 *
 * @param {string} size
 * @returns {boolean}
 */
function isDuration(size) {
  if (typeof size !== "string" || !size) {
    return false;
  }
  const normalized = size.toLowerCase();
  // Word-ish units first; then common abbreviations from the deposit form.
  const durationUnits = [
    "milliseconds",
    "minutes",
    "seconds",
    "months",
    "weeks",
    "years",
    "hours",
    "days",
    "mins",
    "min",
    "secs",
    "sec",
    "hrs",
    "hr",
    "ms",
  ];
  return durationUnits.some((unit) => normalized.includes(unit));
}

/**
 * @param {string|null|undefined} resourceTypeId
 * @returns {boolean}
 */
function isAudiovisualResourceType(resourceTypeId) {
  return (
    typeof resourceTypeId === "string" &&
    (resourceTypeId === "audiovisual" || resourceTypeId.startsWith("audiovisual-"))
  );
}

/**
 * True for empty or placeholder publisher values that should not be shown.
 *
 * @param {unknown} publisher
 * @returns {boolean}
 */
function isHiddenPublisher(publisher) {
  if (typeof publisher !== "string") {
    return true;
  }
  const normalized = publisher.trim().toLowerCase();
  return !normalized || normalized === "unknown" || normalized === "unspecified";
}

function getCustomFieldComponents({ sectionFields, customFields, detailOrder }) {
  if (detailOrder) {
    sectionFields = detailOrder.map(({ section }) =>
      sectionFields.find((fieldCfg) => fieldCfg.field === section)
    );
  }

  return sectionFields.map((fieldCfg) => {
    const fieldValue = customFields[fieldCfg.field];
    if (!!fieldValue) {
      if (typeof fieldValue === "object") {
        let entries = Object.entries(fieldValue);
        const orderSubsections = detailOrder.find(
          ({ section }) => section === fieldCfg.field
        )?.subsections;
        if (orderSubsections) {
          entries = orderSubsections.reduce((acc, { section }) => {
            const match = entries.find(([key]) => key === section);
            return match ? [...acc, match] : acc;
          }, []);
        }
        return (
          <>
            {entries.map(([key, value]) => (
              <DetailItem
                key={key}
                title={fieldCfg.props[key].label}
                value={value}
                trueLabel={fieldCfg.props[key].trueLabel}
                falseLabel={fieldCfg.props[key].falseLabel}
                isVocabulary={fieldCfg.props[key].isVocabulary}
              />
            ))}
          </>
        );
      } else {
        return (
          <DetailItem
            key={fieldCfg.field}
            title={fieldCfg.props.label}
            value={fieldValue}
            trueLabel={fieldCfg.props.trueLabel}
            falseLabel={fieldCfg.props.falseLabel}
            isVocabulary={fieldCfg.props.isVocabulary}
          />
        );
      }
    } else {
      return null;
    }
  });
}

const References = ({ references, identifierSchemes }) => {
  return (
    <>
      {references.map(({ reference, identifier, scheme }) => (
        <dd>
          {reference.reference}
          {identifier &&
            (scheme ? ` (${identifierSchemes[scheme]} - ${identifier})` : ` (${identifier})`)}
        </dd>
      ))}
    </>
  );
};

const AdditionalDates = ({ dates }) => {
  return (
    <>
      {dates.map(({ type, date: dateValue, description }) => (
        <React.Fragment key={type.title_l10n}>
          <dt className="ui tiny header">{type.title_l10n}</dt>
          <dd>
            {dateValue}
            {description && <span className="text-muted"> ({description})</span>}
          </dd>
        </React.Fragment>
      ))}
    </>
  );
};

const FundingItem = ({ item, index }) => {
  const { award, funder } = item;

  if (award) {
    const { title_l10n, number, identifiers } = award;

    return (
      <dl className="details-list mt-0">
        {title_l10n && (
          <dt className="ui tiny header">
            <span className="mr-5">{title_l10n}</span>
            {number && (
              <span className="ui mini basic label ml-0 mr-5" id={`number-label-${index}`}>
                {number}
              </span>
            )}
            {identifiers &&
              identifiers
                .filter((identifier) => identifier.scheme === "url")
                .map((identifier) => (
                  <a
                    key={identifier.identifier}
                    href={identifier.identifier}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={i18next.t("Open external link")}
                  >
                    <i className="external alternate icon"></i>
                  </a>
                ))}
          </dt>
        )}
        {funder && <dd className="text-muted">{funder.name}</dd>}
      </dl>
    );
  } else {
    return <h4 className="ui tiny header">{funder.name}</h4>;
  }
};

function Funding({ funding }) {
  return (
    <>
      {funding.map((item, index) => (
        <FundingItem key={index} item={item} index={index} />
      ))}
    </>
  );
}

function IdentifiersForGroup({ identifiers, identifierSchemes, landingUrls }) {
  return (
    <>
      {identifiers.map(({ scheme, identifier, resource_type }) => {
        if (!identifier || !scheme) return null;
        const pidUrl = toPidUrl(identifier, scheme, landingUrls);
        const schemeLabel = identifierSchemes?.[scheme] ?? scheme;
        return (
          <dd key={identifier}>
            <span className="text-muted">{`${schemeLabel}: `}</span>
            {pidUrl ? (
              <a
                href={pidUrl}
                target="_blank"
                rel="noopener noreferrer"
                title={i18next.t("Opens in new tab")}
              >
                {identifier}
              </a>
            ) : (
              <span>{identifier}</span>
            )}
            {resource_type && ` (${resource_type.title_l10n})`}
          </dd>
        );
      })}
    </>
  );
}

function RelatedIdentifiers({ relatedIdentifiers, identifierSchemes, landingUrls }) {
  const groups = groupObjectsBy(
    relatedIdentifiers,
    ({ relation_type }) => relation_type.title_l10n
  );

  return (
    <>
      {Object.entries(groups).map(([relationType, identifiers]) => (
        <React.Fragment key={relationType}>
          <dt className="ui tiny header">{relationType}</dt>
          <IdentifiersForGroup
            identifiers={identifiers}
            identifierSchemes={identifierSchemes}
            landingUrls={landingUrls}
          />
        </React.Fragment>
      ))}
    </>
  );
}

const ISBNLink = ({ isbn, landingUrls }) => (
  <>
    <dt className="ui tiny header">ISBN</dt>
    <dd>
      <a href={toPidUrl(isbn, "isbn", landingUrls)}>{isbn}</a>
    </dd>
  </>
);

const DOITextLink = ({ doi, workDoi }) => {
  const defaultCopyMessage = "Copy the DOI to your clipboard for pasting.";
  const [copyMessage, setCopyMessage] = useState(defaultCopyMessage);

  const handleUrlCopy = (doiURL) => {
    navigator.clipboard.writeText(doiURL);
    setCopyMessage("DOI copied!");
  };
  const resetCopyMessage = () => {
    setCopyMessage(defaultCopyMessage);
  };
  return (
    <>
      <dt className="ui tiny header">
        DOI (this version)
        <Popup
          content={i18next.t("A unique identifier for this version of the work")}
          trigger={<Icon size="tiny" name="info circle" className="ml-5" />}
        />
      </dt>
      <dd key={doi}>
        <Popup
          content={copyMessage}
          trigger={
            <Button
              icon="copy"
              onClick={() => handleUrlCopy(doi)}
              className="right floated doi-copy-button"
            />
          }
          on="hover"
          onClose={resetCopyMessage}
        />
        <a href={`https://doi.org/${doi}`} target="_blank" rel="noopener noreferrer">
          {doi}
        </a>{" "}
        &nbsp;
      </dd>
      {workDoi && (
        <>
          <dt className="ui tiny header">
            DOI (newest version)
            <Popup
              content={
                <small>
                  {i18next.t(
                    "A unique identifier that always points to the latest version of the work"
                  )}
                </small>
              }
              trigger={<Icon size="tiny" name="info circle" className="ml-5" />}
              on="hover"
            />
          </dt>
          <dd>
            <Popup
              content={copyMessage}
              trigger={
                <Button
                  icon="copy"
                  onClick={() => handleUrlCopy(workDoi)}
                  className="right floated doi-copy-button"
                />
              }
              on="hover"
              onClose={resetCopyMessage}
            />
            <a href={`https://doi.org/${workDoi}`} target="_blank" rel="noopener noreferrer">
              {workDoi}
            </a>{" "}
            &nbsp;
          </dd>
        </>
      )}
    </>
  );
};

const URLs = ({ identifiers }) => {
  return (
    <>
      <dt className="ui tiny header">URLs</dt>
      {identifiers
        .filter(({ scheme }) => scheme === "url")
        .map(({ identifier }) => (
          <dd key={identifier}>
            {identifier && (
              <a
                href={identifier}
                target="_blank"
                rel="noopener noreferrer"
                title={i18next.t("Opens in new tab")}
              >
                {identifier}
              </a>
            )}
          </dd>
        ))}
    </>
  );
};

const AlternateIdentifiers = ({ alternateIdentifiers, identifierSchemes, landingUrls }) => {
  const groups = groupObjectsBy(alternateIdentifiers, ({ scheme }) => scheme);
  return Object.keys(groups)
    .filter((scheme) => scheme !== "url")
    .map((scheme) => (
      <React.Fragment key={scheme}>
        <dt className="ui tiny header">{identifierSchemes[scheme]}</dt>
        {groups[scheme].map(({ scheme, identifier }) => (
          <dd key={identifier}>
            {identifier && (
              <a
                href={toPidUrl(identifier, scheme, landingUrls)}
                target="_blank"
                rel="noopener noreferrer"
                title={i18next.t("Opens in new tab")}
              >
                {identifier}
              </a>
            )}
          </dd>
        ))}
      </React.Fragment>
    ));
};

const TitleDetail = ({ titleType, titleLang, title }) => {
  return (
    <React.Fragment key={title}>
      <dt className="ui tiny header">
        {titleType}
        {titleLang && <span className="language text-muted">{` (${titleLang})`}</span>}
      </dt>
      <dd>{title}</dd>
    </React.Fragment>
  );
};

const AdditionalTitles = ({ addTitles }) => {
  return (
    <>
      {addTitles.map(({ type, lang, title }) => (
        <TitleDetail
          key={title}
          titleType={type.title_l10n}
          titleLang={lang && lang.title_l10n}
          title={title}
        />
      ))}
    </>
  );
};

const Volumes = ({ volumes }) => {
  let volString = "";
  const this_vol = volumes["volume"] ? `Volume ${volumes["volume"]}` : null;
  const vols = volumes["total_volumes"] ? volumes["total_volumes"] : null;
  if (this_vol && vols) {
    volString = `${this_vol} of ${vols}`;
  } else if (this_vol) {
    volString = this_vol;
  } else {
    volString = `${vols} volumes`;
  }
  return (
    <React.Fragment key="volumes">
      <dt className="ui tiny header">Volumes</dt>
      <dd>{volString}</dd>
    </React.Fragment>
  );
};

/**
 * Format `kcr:book_series` entries for the details list.
 *
 * @param {object} props
 * @param {Array<{ series_title?: string, series_volume?: string }>} props.series
 */
const BookSeries = ({ series }) => {
  const entries = (Array.isArray(series) ? series : []).filter(
    (entry) => entry?.series_title || entry?.series_volume
  );
  if (!entries.length) {
    return null;
  }
  return (
    <React.Fragment key="book-series">
      <dt className="ui tiny header">{i18next.t("Series")}</dt>
      {entries.map(({ series_title: title, series_volume: volume }, index) => {
        const line = [title, volume ? `vol. ${volume}` : null].filter(Boolean).join(", ");
        return <dd key={`${title || "series"}-${volume || index}`}>{line}</dd>;
      })}
    </React.Fragment>
  );
};

/** Function to get the list of publication details for display.
 *
 * @param {*} record The record object
 * @param {*} doiBadgeUrl The URL of the DOI badge image
 * @param {*} detailOrder The order of the details to display. An array
 *  of strings that should match titles in the detailsInfo list within
 *  this function.
 * @returns Array of objects with title and value. The values are React components.
 */
const getDetailsComponents = ({
  detailDisplayTypeToFamily,
  detailOrder,
  doiBadgeUrl,
  hasFiles,
  iconsKcUsername,
  iconsGnd,
  iconsOrcid,
  iconsRor,
  identifierSchemes,
  landingUrls,
  localizedStats,
  record,
  showDecimalSizes,
}) => {
  const idDoi = record.pids.doi ? record.pids.doi.identifier : null;
  const workDoi = record.parent.pids.doi ? record.parent.pids.doi.identifier : null;
  const imprintDisplay = imprintDisplayForRecord(record, detailDisplayTypeToFamily);
  const detailsInfo = [
    {
      title: i18next.t("Additional dates"),
      value: record.ui.dates ? <AdditionalDates dates={record.ui.dates} /> : null,
    },
    {
      title: i18next.t("Additional titles"),
      value: record.ui.additional_titles ? (
        <AdditionalTitles addTitles={record.ui.additional_titles} />
      ) : null,
    },
    {
      title: i18next.t("Alternate identifiers"),
      // `.filter()` always returns an array; empty arrays are truthy in JS.
      value: record.metadata.identifiers?.some((id) => id.scheme !== "url") ? (
        <AlternateIdentifiers
          alternateIdentifiers={record.metadata.identifiers}
          identifierSchemes={identifierSchemes}
          landingUrls={landingUrls}
        />
      ) : null,
    },
    {
      title: i18next.t("Analytics"),
      value: (
        <Analytics
          record={record}
          hasFiles={hasFiles}
          localizedStats={localizedStats}
          showDecimalSizes={showDecimalSizes}
        />
      ),
    },
    {
      title: THESIS_DETAIL_FIELD_LABELS.university(),
      value: getThesisFieldValue(record, "university"),
    },
    {
      title: THESIS_DETAIL_FIELD_LABELS.department(),
      value: getThesisFieldValue(record, "department"),
    },
    {
      title: THESIS_DETAIL_FIELD_LABELS.type(),
      value: getThesisFieldValue(record, "type"),
    },
    {
      title: THESIS_DETAIL_FIELD_LABELS.date_submitted(),
      value: getThesisFieldValue(record, "date_submitted"),
    },
    {
      title: THESIS_DETAIL_FIELD_LABELS.date_defended(),
      value: getThesisFieldValue(record, "date_defended"),
    },
    {
      title: i18next.t("Discipline"),
      value: record.custom_fields["kcr:discipline"] ? record.custom_fields["kcr:discipline"] : null,
    },
    {
      // Non-thesis "Discipline details" panel (thesis uses Awarding department).
      title: i18next.t("Department"),
      value: record.custom_fields["kcr:institution_department"]
        ? record.custom_fields["kcr:institution_department"]
        : null,
    },
    {
      // Instructional Details tab (thesis panel keeps "Discipline").
      title: i18next.t("Department or discipline"),
      value: record.custom_fields["kcr:discipline"] ? record.custom_fields["kcr:discipline"] : null,
    },
    {
      title: i18next.t("Chapter label"),
      value: record.ui.custom_fields["kcr:chapter_label"]
        ? record.ui.custom_fields["kcr:chapter_label"]
        : null,
    },
    {
      title: i18next.t("Conference"),
      value: record.ui.conference ? (
        <ConferenceDetailSection conference={record.ui.conference} />
      ) : null,
    },
    {
      title: i18next.t("Conference organization"),
      value: record.ui.custom_fields["kcr:meeting_organization"]
        ? record.ui.custom_fields["kcr:meeting_organization"]
        : null,
    },
    {
      title: i18next.t("Contributors"),
      value: (
        <Creatibutors
          creators={record.ui.creators}
          contributors={record.ui.contributors}
          iconsRor={iconsRor}
          iconsOrcid={iconsOrcid}
          iconsKcUsername={iconsKcUsername}
          iconsGnd={iconsGnd}
          landingUrls={landingUrls}
        />
      ),
    },
    {
      title: i18next.t("Course"),
      value: imprintDisplay.course,
    },
    {
      title: i18next.t("Course title"),
      value: record.custom_fields["kcr:course_title"]
        ? record.custom_fields["kcr:course_title"]
        : null,
    },
    {
      title: i18next.t("Course URL"),
      value: record.custom_fields["kcr:publication_url"]
        ? record.custom_fields["kcr:publication_url"]
        : null,
    },
    {
      title: i18next.t("Development status"),
      value: record.ui.custom_fields["code:developmentStatus"]
        ? record.ui.custom_fields["code:developmentStatus"]["title_l10n"]
        : null,
    },
    {
      title: i18next.t("DOI badge"),
      value:
        idDoi !== null ? (
          <Doi
            key={"doi_badge"}
            idDoi={idDoi}
            doiBadgeUrl={doiBadgeUrl}
            doiLink={record.links.doi}
          />
        ) : null,
    },
    {
      title: i18next.t("DOI"),
      value:
        idDoi !== null ? (
          <DOITextLink key={"doi"} doiLink={record.links.doi} doi={idDoi} workDoi={workDoi} />
        ) : null,
    },
    {
      title: i18next.t("Edition"),
      value: record.custom_fields["kcr:edition"] ? record.custom_fields["kcr:edition"] : null,
    },
    {
      title: i18next.t("Funding"),
      value: record.ui.funding ? <Funding funding={record.ui.funding} /> : null,
    },
    {
      title: i18next.t("ISBN"),
      value: imprintDisplay.isbn ? (
        <ISBNLink isbn={imprintDisplay.isbn} landingUrls={landingUrls} />
      ) : null,
    },
    {
      title: i18next.t("ISSN"),
      value: imprintDisplay.issn,
    },
    {
      title: i18next.t("In proceedings"),
      value: imprintDisplay.inProceedings,
    },
    {
      title: i18next.t("Institution"),
      value: record.custom_fields["kcr:sponsoring_institution"]
        ? record.custom_fields["kcr:sponsoring_institution"]
        : null,
    },
    {
      title: i18next.t("Formats"),
      value: record.metadata.formats?.length ? record.metadata.formats.join(", ") : null,
    },
    {
      title: i18next.t("Languages"),
      value: record.ui.languages?.length
        ? record.ui.languages.map(({ title_l10n }) => title_l10n).join(", ")
        : null,
    },
    {
      title: i18next.t("Media and materials"),
      value: record.custom_fields["kcr:media"]?.length
        ? record.custom_fields["kcr:media"].join(", ")
        : null,
    },
    {
      title: i18next.t("Programming languages"),
      value: record.custom_fields["code:programmingLanguage"]
        ? record.custom_fields["code:programmingLanguage"]
        : null,
    },
    {
      title: i18next.t("Project title"),
      value: record.custom_fields["kcr:project_title"]
        ? record.custom_fields["kcr:project_title"]
        : null,
    },
    {
      title: i18next.t("Publication date"),
      value: imprintDisplay.suppressPublicationDate ? null : record.ui.publication_date_l10n_long,
    },
    {
      title: i18next.t("Project or publication website"),
      value: record.custom_fields["kcr:publication_url"]
        ? record.custom_fields["kcr:publication_url"]
        : null,
    },
    {
      title: i18next.t("Place"),
      value: imprintDisplay.place,
    },
    {
      title: i18next.t("Publisher"),
      value: isHiddenPublisher(record.metadata.publisher) ? null : record.metadata.publisher,
    },
    {
      title: i18next.t("Published in"),
      value: imprintDisplay.publishedIn,
    },
    {
      title: i18next.t("References"),
      value: record.ui.references ? (
        <References references={record.ui.references} identifierSchemes={identifierSchemes} />
      ) : null,
    },
    {
      title: i18next.t("Related identifiers"),
      value: record.ui.related_identifiers ? (
        <RelatedIdentifiers
          relatedIdentifiers={record.ui.related_identifiers}
          identifierSchemes={identifierSchemes}
          landingUrls={landingUrls}
        />
      ) : null,
    },
    {
      title: i18next.t("Source repository"),
      value: record.custom_fields["code:codeRepository"]
        ? record.custom_fields["code:codeRepository"]
        : null,
    },
    {
      title: i18next.t("Resource type"),
      value: record.ui.resource_type.title_l10n,
    },
    {
      title: i18next.t("Series"),
      value: record.custom_fields["kcr:book_series"]?.some(
        (entry) => entry?.series_title || entry?.series_volume
      ) ? (
        <BookSeries series={record.custom_fields["kcr:book_series"]} />
      ) : null,
    },
    {
      // Audiovisual types always label metadata.sizes as Duration; other types
      // fall back to a value heuristic (e.g. "30 min" vs "32 cm").
      title: i18next.t("Sizes"),
      value: (() => {
        const sizes = record.metadata.sizes;
        if (!sizes?.length) {
          return null;
        }
        const asDuration =
          isAudiovisualResourceType(record.metadata?.resource_type?.id) ||
          sizes.some((size) => isDuration(size));
        return asDuration ? null : sizes.join(", ");
      })(),
    },
    {
      title: i18next.t("Duration"),
      value: (() => {
        const sizes = record.metadata.sizes;
        if (!sizes?.length) {
          return null;
        }
        const asDuration =
          isAudiovisualResourceType(record.metadata?.resource_type?.id) ||
          sizes.some((size) => isDuration(size));
        return asDuration ? sizes.join(", ") : null;
      })(),
    },
    {
      title: i18next.t("Sponsoring institution"),
      value: record.custom_fields["kcr:sponsoring_institution"]
        ? record.custom_fields["kcr:sponsoring_institution"]
        : null,
    },
    {
      title: i18next.t("URLs"),
      // `.filter()` always returns an array; empty arrays are truthy in JS.
      value: record.metadata.identifiers?.some((id) => id.scheme === "url") ? (
        <URLs identifiers={record.metadata.identifiers} />
      ) : null,
    },
    {
      title: i18next.t("Version"),
      value: record.metadata.version ? record.metadata.version : null,
    },
    {
      title: i18next.t("Volumes"),
      value: record.custom_fields["kcr:volumes"] ? (
        <Volumes volumes={record.custom_fields["kcr:volumes"]} />
      ) : null,
    },
  ];

  const filteredDetailsInfo = detailsInfo.filter(
    ({ title, value }) =>
      ((typeof value === "string" && value) || React.isValidElement(value)) &&
      detailOrder.includes(title)
  );
  const sortedDetailsInfo = filteredDetailsInfo.toSorted(
    (a, b) => detailOrder.indexOf(a.title) - detailOrder.indexOf(b.title)
  );

  const detailsComponentArray = sortedDetailsInfo.map(({ title, value }) =>
    typeof value === "string" ? <DetailItem title={title} value={value} key={title} /> : value
  );

  return detailsComponentArray.length > 0 ? detailsComponentArray : null;
};

const DetailItem = ({ title, value, trueLabel, falseLabel, isVocabulary }) => {
  let valueComponent = <dd></dd>;
  if (typeof value === "string") {
    valueComponent = <dd dangerouslySetInnerHTML={{ __html: value }} />;
  } else if (typeof value === "boolean") {
    valueComponent = <dd>{value ? trueLabel : falseLabel}</dd>;
  } else if (isVocabulary) {
    valueComponent = <dd>{value.join(", ")}</dd>;
  } else if (Array.isArray(value) && value.length > 0 && typeof value[0] === "string") {
    valueComponent = <dd>{value.join(", ")}</dd>;
  } else {
    valueComponent = <dd>{value}</dd>;
  }

  return (
    <React.Fragment key={title}>
      <dt className="ui tiny header">{title}</dt>
      {valueComponent}
    </React.Fragment>
  );
};

const ConferenceDetailSection = ({ conference }) => {
  let titlePiece = conference.url ? (
    <a href={conference.url}>
      <i className="fa fa-external-link"></i> {conference.title}
    </a>
  ) : (
    `${conference.title}`
  );
  let conferencePieces = [
    conference.place,
    conference.dates,
    conference.session,
    conference.session_part,
  ];
  conferencePieces = conferencePieces.filter((piece) => piece);
  const eventBody =
    conferencePieces.length > 0 ? (
      <>
        {titlePiece}, {conferencePieces.join(", ")}
      </>
    ) : (
      titlePiece
    );

  return (
    <>
      {conference.title && (
        <>
          <dt className="ui tiny header">Event</dt>
          <dd>{eventBody}</dd>
        </>
      )}
      {conference.url && !conference.title && (
        <>
          <dt className="ui tiny header">Event</dt>
          <dd>
            <a href={conference.url}>
              <i className="fa fa-external-link"></i> {i18next.t("Conference website")}
            </a>
          </dd>
        </>
      )}
    </>
  );
};

const PublishingDetails = ({
  customFieldsUi,
  detailDisplayTypeToFamily,
  doiBadgeUrl,
  hasFiles,
  iconsKcUsername,
  iconsGnd,
  iconsOrcid,
  iconsRor,
  identifierSchemes,
  landingUrls,
  localizedStats,
  record,
  showDecimalSizes,
  showAccordionIcons = false,
  subsections: accordionSections,
}) => {
  const [activeIndex, setActiveIndex] = useState([1]);
  const customFieldSectionNames = customFieldsUi.map(({ section }) => section);
  const resourceTypeId = record.metadata?.resource_type?.id;
  const resolvedAccordionSections = resolveFamilySubsections(
    accordionSections,
    resourceTypeId,
    detailDisplayTypeToFamily
  );
  const sectionsArray = resolvedAccordionSections.reduce(
    (acc, { section: sectionTitle, subsections, icon, show }) => {
      if (customFieldSectionNames.includes(sectionTitle)) {
        const detailOrder = subsections;
        const sectionCustomFields = customFieldsUi.find(({ section }) => section === sectionTitle);
        const fieldContent = getCustomFieldComponents({
          sectionFields: sectionCustomFields.fields,
          customFields: record.custom_fields,
          detailOrder: detailOrder,
        });
        if (fieldContent[0]) {
          acc.push({
            key: sectionTitle,
            title: { content: sectionTitle, icon: sectionCustomFields.icon },
            content: {
              content: fieldContent,
            },
          });
        }
      } else {
        const detailOrder = subsections?.map(({ section }) => section);
        acc.push({
          title: { content: sectionTitle, icon: icon },
          content: {
            content: getDetailsComponents({
              customFieldsUi: customFieldsUi,
              detailDisplayTypeToFamily: detailDisplayTypeToFamily,
              detailOrder: detailOrder,
              doiBadgeUrl: doiBadgeUrl,
              hasFiles: hasFiles,
              iconsKcUsername: iconsKcUsername,
              iconsGnd: iconsGnd,
              iconsOrcid: iconsOrcid,
              iconsRor: iconsRor,
              identifierSchemes: identifierSchemes,
              landingUrls: landingUrls,
              localizedStats: localizedStats,
              record: record,
              showDecimalSizes: showDecimalSizes,
            }),
          },
          show: show,
        });
      }
      return acc;
    },
    []
  );

  const handleOpen = useCallback((index) => {
    setActiveIndex((prev) => (prev.includes(index) ? prev : [...prev, index]));
  }, []);

  const handleClose = useCallback((index) => {
    setActiveIndex((prev) => prev.filter((i) => i !== index));
  }, []);

  return (
    <Accordion fluid exclusive={false} className="publishing-details-accordion">
      {sectionsArray.map(
        ({ title, content, show }, idx) =>
          content.content && (
            <PublishingDetailsAccordionPanel
              key={title.content || idx}
              title={title}
              content={content}
              show={show}
              index={idx}
              open={activeIndex.includes(idx)}
              onOpen={handleOpen}
              onClose={handleClose}
              showAccordionIcons={showAccordionIcons}
            />
          )
      )}
    </Accordion>
  );
};

/**
 * One PublishingDetails accordion panel with measured-height open/close.
 *
 * Uses a plain `.content` div (not `Accordion.Content`) so we can attach a ref
 * and keep the panel measurable while collapsed via CSS (`display: block` +
 * `height: 0`), matching Semantic UI's jQuery slide behavior.
 *
 * @param {object} props
 * @param {{ content: string, icon?: string }} props.title
 * @param {{ content: React.ReactNode[] }} props.content
 * @param {string} [props.show]
 * @param {number} props.index
 * @param {boolean} props.open
 * @param {(index: number) => void} props.onOpen
 * @param {(index: number) => void} props.onClose
 * @param {boolean} [props.showAccordionIcons]
 */
function PublishingDetailsAccordionPanel({
  title,
  content,
  show,
  index,
  open,
  onOpen,
  onClose,
  showAccordionIcons = false,
}) {
  const contentRef = useRef(null);
  const { isAnimating, expand, collapse } = useMeasuredHeightAnimation(contentRef, {
    open,
    onOpen: () => onOpen(index),
    onClose: () => onClose(index),
    // Lift CSS `height: 0` briefly so scrollHeight is the full open size.
    // (Parent must also stay `display: block` when closed — see accordion.overrides.)
    openMeasure: { addClass: "details-height-animating" },
  });
  // Keep `.active` (background) through the close tween; padding lives on the
  // inner `.details-list` so it clips with height instead of leftover strip.
  const contentActive = open || isAnimating;

  return (
    <>
      <Accordion.Title
        as="button"
        active={open}
        index={index}
        onClick={() => (open ? collapse() : expand())}
        className={`${title.content} ${show}`}
      >
        <Icon name={!!title.icon && !!showAccordionIcons ? title.icon : "dropdown"} />
        {title.content}
      </Accordion.Title>
      <div
        ref={contentRef}
        className={`content ui ${title.content} ${show}${
          contentActive ? " active" : ""
        }${isAnimating ? " details-height-animating" : ""}`}
      >
        <dl className="details-list mt-0 pt-0 rel-pr-1 rel-pb-1 rel-pl-1">
          {content.content.map((component) => component)}
        </dl>
      </div>
    </>
  );
}

export { PublishingDetails, getDetailsComponents };
