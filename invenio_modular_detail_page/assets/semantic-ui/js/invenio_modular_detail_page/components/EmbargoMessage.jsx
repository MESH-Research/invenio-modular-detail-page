import React from "react";
import { i18next } from "@translations/invenio_modular_detail_page/i18next";

const EmbargoMessage = ({ children, record }) => {
  return (
    <div
      className={`ui ${record.ui.access_status.message_class} message file-box-message rel-mt-1`}
    >
      <i className={`ui ${record.ui.access_status.icon} icon`}></i>
      <b>{record.ui.access_status.title_l10n}</b>
      <p>{record.ui.access_status.description_l10n}</p>
      {!!record.access.embargo.reason ? (
        <p>
          {i18next.t("Why this restriction")}? {record.access.embargo.reason}
        </p>
      ) : (
        ""
      )}
      {children}
    </div>
  );
};

export { EmbargoMessage };
