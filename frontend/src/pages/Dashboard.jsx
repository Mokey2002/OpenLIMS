import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Badge,
  Card,
  OverlayTrigger,
  ProgressBar,
  Table,
  Tooltip,
} from "react-bootstrap";
import { Link } from "react-router-dom";
import { apiGet } from "../api";
import ProjectOverview from "../components/ProjectOverview";
import { useLanguage } from "../i18n";
import { auditAction, auditDescription, auditRecord } from "../utils/auditDisplay";

const dashboardRequests = {
  samples: "/api/v1/samples/",
  events: "/api/v1/events/",
  workItems: "/api/v1/work-items/",
  projects: "/api/v1/projects/?page_size=6",
};

function listResults(data) {
  return Array.isArray(data) ? data : data?.results ?? [];
}

function formatTimestamp(ts) {
  try {
    return new Date(ts).toLocaleString();
  } catch {
    return ts;
  }
}

function actionVariant(action) {
  switch (action) {
    case "CREATED":
      return "success";
    case "UPDATED":
      return "primary";
    case "DELETED":
      return "danger";
    case "STATUS_CHANGED":
      return "warning";
    case "PROJECT_POSTED":
      return "info";
    case "PROJECT_ASSIGNED":
      return "secondary";
    case "RESULTS_IMPORTED":
      return "dark";
    case "SEQUENCE_WORKSPACE_CREATED":
      return "success";
    case "SEQUENCE_WORKSPACE_UPDATED":
      return "primary";
    case "SEQUENCE_WORKSPACE_DELETED":
      return "danger";
    default:
      return "secondary";
  }
}

function InfoTooltip({ text }) {
  return (
    <OverlayTrigger placement="top" overlay={<Tooltip>{text}</Tooltip>}>
      <span
        aria-label="More information"
        role="button"
        onClick={(e) => e.preventDefault()}
        style={{
          cursor: "help",
          marginLeft: "6px",
          color: "#6b7280",
          fontWeight: 700,
          fontSize: "0.85rem",
        }}
      >
        ⓘ
      </span>
    </OverlayTrigger>
  );
}

function MetricCard({ title, value, note, tooltip, to }) {
  const content = (
    <Card className="app-card metric-card h-100">
      <Card.Body>
        <div className="d-flex justify-content-between align-items-start gap-2">
          <div>
            <div className="metric-label">
              {title}
              {tooltip && <InfoTooltip text={tooltip} />}
            </div>

            <div className="metric-value">{value}</div>

            {note ? <div className="metric-note">{note}</div> : null}
          </div>

          <Badge bg="light" text="dark">
            Open
          </Badge>
        </div>
      </Card.Body>
    </Card>
  );

  if (!to) return content;

  return (
    <Link to={to} className="text-decoration-none dashboard-card-link">
      {content}
    </Link>
  );
}

export default function Dashboard() {
  const { t, language } = useLanguage();
  const [datasets, setDatasets] = useState({});

  useEffect(() => {
    const controller = new AbortController();
    for (const [key, path] of Object.entries(dashboardRequests)) {
      apiGet(path, { signal: controller.signal })
        .then(data => {
          if (!controller.signal.aborted) setDatasets(current => ({ ...current, [key]: { data } }));
        })
        .catch(() => {
          if (!controller.signal.aborted) setDatasets(current => ({ ...current, [key]: { error: true } }));
        });
    }
    return () => controller.abort();
  }, []);

  const { samples: sampleRequest, events: eventRequest, workItems: workRequest, projects: projectRequest } = datasets;
  const samples = listResults(sampleRequest?.data);
  const events = listResults(eventRequest?.data);
  const projects = projectRequest?.data ? listResults(projectRequest.data) : null;

  const recentEvents = useMemo(() => {
    return [...events]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, 8);
  }, [events]);

  const statusCounts = useMemo(() => {
    const counts = {
      RECEIVED: 0,
      IN_PROGRESS: 0,
      QC: 0,
      REPORTED: 0,
      ARCHIVED: 0,
    };

    for (const sample of samples) {
      counts[sample.status] = (counts[sample.status] || 0) + 1;
    }

    return counts;
  }, [samples]);

  const totalSamples = samples.length || 1;

  const qcPercent = Math.round((statusCounts.QC / totalSamples) * 100);

  const reportedPercent = Math.round(
    (statusCounts.REPORTED / totalSamples) * 100
  );

  const inProgressPercent = Math.round(
    (statusCounts.IN_PROGRESS / totalSamples) * 100
  );

  return (
    <div className="w-100">
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Overview of samples, projects, work, and recent activity.
          </p>
        </div>
      </div>

      {(sampleRequest?.error || eventRequest?.error || workRequest?.error) && (
        <Alert variant="warning">{t("Could not load all dashboard data.")}</Alert>
      )}

      <div className="stat-grid mb-4">
        <MetricCard
          title="Total Samples"
          value={sampleRequest?.data ? samples.length : "—"}
          note={sampleRequest?.data ? `${statusCounts.REPORTED} reported` : null}
          to="/samples"
          tooltip="Samples are the main lab records tracked through OpenLIMS. They can be linked to projects, containers, results, imports, events, and sequence workspaces."
        />

        <MetricCard
          title="Work Items"
          value={workRequest?.data ? listResults(workRequest.data).length : "—"}
          note={sampleRequest?.data ? `${statusCounts.IN_PROGRESS} samples in progress` : null}
          to="/work-queue"
          tooltip="Work items represent lab tasks or testing steps that need to be completed for samples, such as processing, QC review, or result generation."
        />

        <MetricCard
          title={t("Visible Projects")}
          value={projectRequest?.data?.count ?? projects?.length ?? "—"}
          to="/projects"
          tooltip="Projects group related samples, project notes, team members, imports, results, and saved sequence workspaces together."
        />

        <MetricCard
          title="Events Logged"
          value={eventRequest?.data ? events.length : "—"}
          note={eventRequest?.data ? `${recentEvents.length} recent items below` : null}
          to="/events"
          tooltip="Events are the audit trail. They record important activity such as sample creation, updates, project posts, imports, and result processing."
        />
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-7">
          <Card className="app-card h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="section-title mb-0">
                  Sample Pipeline
                  <InfoTooltip text="The sample pipeline shows where samples are in the lab workflow, from intake to in-progress processing, QC review, reporting, and archiving." />
                </h5>

                <Link to="/samples" className="text-decoration-none">
                  {sampleRequest?.data ? `${samples.length} total samples` : t("Samples")}
                </Link>
              </div>

              {!sampleRequest?.data ? (
                <div className="text-muted">{t(sampleRequest?.error ? "Could not load samples." : "Loading samples...")}</div>
              ) : (
                <>
                  <Link to="/samples?status=REPORTED" className="text-decoration-none">
                    <div className="soft-card mb-3">
                      <div className="d-flex justify-content-between mb-2">
                        <span className="fw-semibold">
                          Reported
                          <InfoTooltip text="Reported samples have completed processing and have final results available." />
                        </span>
                        <span className="feed-meta">{statusCounts.REPORTED}</span>
                      </div>
                      <ProgressBar now={reportedPercent} />
                    </div>
                  </Link>

                  <Link
                    to="/samples?status=IN_PROGRESS"
                    className="text-decoration-none"
                  >
                    <div className="soft-card mb-3">
                      <div className="d-flex justify-content-between mb-2">
                        <span className="fw-semibold">
                          In Progress
                          <InfoTooltip text="In-progress samples are actively being processed or reviewed by the lab team." />
                        </span>
                        <span className="feed-meta">
                          {statusCounts.IN_PROGRESS}
                        </span>
                      </div>
                      <ProgressBar now={inProgressPercent} variant="info" />
                    </div>
                  </Link>

                  <Link to="/samples?status=QC" className="text-decoration-none">
                    <div className="soft-card mb-3">
                      <div className="d-flex justify-content-between mb-2">
                        <span className="fw-semibold">
                          QC
                          <InfoTooltip text="QC samples need quality control review before they can be reported or archived." />
                        </span>
                        <span className="feed-meta">{statusCounts.QC}</span>
                      </div>
                      <ProgressBar now={qcPercent} variant="warning" />
                    </div>
                  </Link>

                  <div className="row g-3 mt-1">
                    <div className="col-md-6">
                      <Link
                        to="/samples?status=RECEIVED"
                        className="text-decoration-none"
                      >
                        <div className="soft-card h-100">
                          <div className="feed-meta mb-1">
                            Received
                            <InfoTooltip text="Received samples have been entered into OpenLIMS but may not have started processing yet." />
                          </div>
                          <div className="fs-4 fw-bold">
                            {statusCounts.RECEIVED}
                          </div>
                        </div>
                      </Link>
                    </div>

                    <div className="col-md-6">
                      <Link
                        to="/samples?status=ARCHIVED"
                        className="text-decoration-none"
                      >
                        <div className="soft-card h-100">
                          <div className="feed-meta mb-1">
                            Archived
                            <InfoTooltip text="Archived samples are completed records kept for history, traceability, and audit purposes." />
                          </div>
                          <div className="fs-4 fw-bold">
                            {statusCounts.ARCHIVED}
                          </div>
                        </div>
                      </Link>
                    </div>
                  </div>
                </>
              )}
            </Card.Body>
          </Card>
        </div>

        <div className="col-lg-5">
          <ProjectOverview projects={projects?.slice(0, 6)} unavailable={projectRequest?.error} />
        </div>
      </div>

      <Card className="app-card">
        <Card.Body>
          <div className="toolbar-row mb-3">
            <h5 className="section-title mb-0">
              Recent Activity
              <InfoTooltip text="Recent Activity shows the latest audit events in OpenLIMS, including sample changes, project updates, imports, result creation, and other tracked actions." />
            </h5>

            <Link to="/events" className="text-decoration-none">
              View all
            </Link>
          </div>

          {!eventRequest?.data ? (
            <div className="text-muted">{t(eventRequest?.error ? "Could not load recent events." : "Loading...")}</div>
          ) : recentEvents.length === 0 ? (
            <div className="empty-state">No recent events yet.</div>
          ) : (
            <Table responsive hover className="app-table">
              <thead>
                <tr>
                  <th>
                    Time
                    <InfoTooltip text="When the event happened." />
                  </th>
                  <th>
                    Action
                    <InfoTooltip text="The type of action that was recorded, such as CREATED, UPDATED, STATUS_CHANGED, or RESULTS_IMPORTED." />
                  </th>
                  <th>
                    Entity
                    <InfoTooltip text="The OpenLIMS object affected by the event, such as a sample, project, import job, or sequence workspace." />
                  </th>
                  <th>
                    Actor
                    <InfoTooltip text="The user who performed the action. A blank actor can mean the system or an unauthenticated instrument process created the event." />
                  </th>
                </tr>
              </thead>

              <tbody>
                {recentEvents.map((event) => (
                  <tr key={event.id}>
                    <td>{formatTimestamp(event.timestamp)}</td>

                    <td>
                      <Badge bg={actionVariant(event.action)}>
                        {auditAction(event, t)}
                      </Badge>
                      <div className="small text-muted mt-1" translate="no">{auditDescription(event, t, language)}</div>
                    </td>

                    <td>
                      <span translate="no">{auditRecord(event, t)}</span>
                    </td>

                    <td>{event.actor_username || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
