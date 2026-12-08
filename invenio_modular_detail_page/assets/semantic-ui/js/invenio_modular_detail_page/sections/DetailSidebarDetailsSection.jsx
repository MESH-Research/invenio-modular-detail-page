import React from "react";
import { i18next } from "@translations/invenio_modular_detail_page/i18next";
import { getDetailsComponents } from "../components/PublishingDetails";
import { resolveFamilySubsections } from "../util/detailDisplayFamilies";
import Overridable from "react-overridable";

const SidebarDetailsSection = (props) => {
  const {
    customFieldsUi,
    detailDisplayTypeToFamily,
    doiBadgeUrl,
    identifierSchemes,
    landingUrls,
    record,
    subsections,
    show,
    show_heading,
  } = props;
  const resourceTypeId = record.metadata?.resource_type?.id;
  const resolvedSubsections = resolveFamilySubsections(
    subsections,
    resourceTypeId,
    detailDisplayTypeToFamily,
  );
  const detailOrder = resolvedSubsections.map(({ section }) => section);
  const resourceTypeFilter = resourceTypeId?.includes("-")
    ? `${resourceTypeId.split("-")[0]}%2Binner:${resourceTypeId}`
    : resourceTypeId;
  const resourceTypeSearchHref = resourceTypeFilter
    ? `/search?q=&f=resource_type:${resourceTypeFilter}&l=list&p=1&s=10&sort=newest`
    : null;

  return (
    <Overridable
      id="InvenioModularDetailPage.SidebarDetailsSection.layout"
      {...props}
    >
      <div
        id="publication-details"
        className={`sidebar-container ${show}`}
        aria-label={i18next.t("Publication details")}
      >
        {show_heading === true && (
          <h2 className="ui medium top attached header mt-0 pb-0">
            {i18next.t("Details")}
          </h2>
        )}
        <div
          id="record-details"
          className={`ui segment rdm-sidebar${
            show_heading === true ? " bottom attached pt-0" : ""
          }`}
        >
          <div className="badges-row">
            {record.ui.resource_type &&
              (resourceTypeSearchHref ? (
                <a
                  href={resourceTypeSearchHref}
                  className="ui label horizontal small basic mb-5"
                  title={i18next.t("Resource type")}
                >
                  {record.ui.resource_type.title_l10n}
                </a>
              ) : (
                <span
                  className="ui label horizontal small basic mb-5"
                  title={i18next.t("Resource type")}
                >
                  {record.ui.resource_type.title_l10n}
                </span>
              ))}

            <span
              className={`ui label horizontal small access-status ${record.ui.access_status.id} mb-5`}
              title={i18next.t("Access status")}
              data-tooltip={record.ui.access_status.description_l10n}
              data-inverted=""
            >
              {record.ui.access_status.icon && (
                <i className={`icon ${record.ui.access_status.icon}`}></i>
              )}
              {record.ui.access_status.title_l10n}
            </span>
          </div>

          <dl className="details-list mt-0">
            {getDetailsComponents({
              customFieldsUi,
              detailDisplayTypeToFamily,
              detailOrder,
              doiBadgeUrl,
              identifierSchemes,
              landingUrls,
              record,
            })}
          </dl>
        </div>
      </div>
    </Overridable>
  );
};

export { SidebarDetailsSection };
