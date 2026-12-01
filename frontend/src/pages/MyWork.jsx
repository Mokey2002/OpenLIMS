import { useCallback, useEffect, useRef, useState } from "react";
import { Alert, Badge, Button, Card, Col, Row, Spinner, Table } from "react-bootstrap";
import { Link } from "react-router-dom";
import { apiGet } from "../api";
import { prioritizeWork, workAction } from "../utils/workPriorities.mjs";
import GettingStartedActions from "../components/GettingStartedActions";
import ProjectOverview from "../components/ProjectOverview";
import WorkspacePreferences from "../components/WorkspacePreferences";
import { defaultWorkspace } from "../workspaceDefaults";
import { useLanguage } from "../i18n";

function isPast(value) {
  return Boolean(value && new Date(value).getTime() < Date.now());
}

function statusVariant(status) {
  if (["FAILED", "REJECTED", "RERUN_REQUIRED"].includes(status)) return "danger";
  if (["PENDING_REVIEW", "TRIAGE", "SUBMITTED"].includes(status)) return "warning";
  if (["IN_PROGRESS", "APPROVED"].includes(status)) return "info";
  if (["COMPLETED", "REVIEWED", "LOCKED"].includes(status)) return "success";
  return "secondary";
}

function SummaryCard({ label, value, hint, to }) {
  const body = (
    <Card className="h-100 shadow-sm border-0">
      <Card.Body>
        <div className="text-muted small text-uppercase fw-semibold">{label}</div>
        <div className="display-6 fw-bold mb-1">{value}</div>
        <div className="small text-muted">{hint}</div>
      </Card.Body>
    </Card>
  );
  return to ? <Link className="text-decoration-none text-reset" to={to}>{body}</Link> : body;
}

export default function MyWork() {
  const [view, setView] = useState(defaultWorkspace);
  const { language, t } = useLanguage();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const requestRef = useRef(null);
  const load = useCallback(async () => {
    requestRef.current?.abort();
    const controller = new AbortController();
    requestRef.current = controller;
    setLoading(true);
    setError("");
    try {
      const next = await apiGet("/api/v1/my-work/", { signal: controller.signal });
      if (!controller.signal.aborted) setData(next);
    } catch (e) {
      if (!controller.signal.aborted) setError(e.message || String(e));
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const refreshVisible = () => { if (!document.hidden) void load(); };
    const onMutation = (event) => { if (event.detail?.state === "success") refreshVisible(); };
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    window.addEventListener("openlims:request", onMutation);
    const timer = setInterval(refreshVisible, 60_000);
    return () => {
      requestRef.current?.abort();
      clearInterval(timer);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
      window.removeEventListener("openlims:request", onMutation);
    };
  }, [load]);

  if (!data) {
    return error
      ? <Alert variant="danger">{error} <Button onClick={load}>Retry</Button></Alert>
      : <div className="py-5 text-center"><Spinner animation="border" /></div>;
  }

  const summary = data.summary;
  const alertCount = summary.inventory_alerts + summary.unread_notifications;
  const visibleWork = prioritizeWork(data.assigned_work).filter(item => (!view.status || item.status === view.status) && `${item.name} ${item.sample_code} ${item.project_code}`.toLowerCase().includes(view.query.toLowerCase()));
  const columnLabels = language === "es" ? { name: "Trabajo", sample: "Muestra", status: "Estado", qc: "QC", due: "Vencimiento" } : { name: "Work", sample: "Sample", status: "Status", qc: "QC", due: "Due" };

  return (
    <div data-testid="my-work-page" aria-busy={loading}>
      {error && <Alert variant="warning">Could not refresh. Showing the last loaded data. {error}</Alert>}
      <div className="d-flex justify-content-between align-items-start gap-3 mb-4 flex-wrap">
        <div>
          <h2 className="mb-1">My Work</h2>
          <p className="text-muted mb-0">
            One place for assigned work, requests, experiments, QC, alerts, and overdue items.
          </p>
        </div>
        <Button variant="outline-dark" size="sm" onClick={load} disabled={loading}>{loading ? "Refreshing…" : "Refresh"}</Button>
      </div>

      <Row className="g-3 mb-4">
        <Col lg={data.projects ? 7 : 12}>
          <Card className="app-card h-100">
            <Card.Body>
              <h3 className="h5">{t("Your priorities")}</h3>
              <p className="text-muted">{t("Overdue work comes first, followed by results needing review or a retry. Open an item to check its details before acting.")}</p>
              <div className="d-flex gap-2 flex-wrap">
                {summary.overdue > 0 && <Button href="#overdue" variant="outline-danger">{t("Check overdue work")} ({summary.overdue})</Button>}
                {summary.qc > 0 && <Button as={Link} to="/qc-review" variant="outline-dark">{t("Review results")} ({summary.qc})</Button>}
                {data.notebook_enabled && summary.experiments > 0 && <Button as={Link} to="/notebook" variant="outline-dark">{t("Continue experiment")} ({summary.experiments})</Button>}
                {summary.requests > 0 && <Button as={Link} to="/workflow-requests" variant="outline-dark">{t("Review requests")} ({summary.requests})</Button>}
              </div>
              {summary.assigned === 0 && summary.overdue === 0 && summary.qc === 0 && summary.experiments === 0 && summary.requests === 0 && <><p>{t("You have no active priorities. Register a sample or import a file to begin, or ask your project administrator to assign work.")}</p><GettingStartedActions /></>}
            </Card.Body>
          </Card>
        </Col>
        {data.projects && <Col lg={5}><ProjectOverview projects={data.projects} /></Col>}
      </Row>
      <WorkspacePreferences value={view} onChange={setView} />
      <p><Link to="/getting-started">{language === "es" ? "Primeros pasos: configura tu laboratorio" : "Getting started: set up your lab"}</Link></p>
      {view.widgets.includes("summary") && <Row className="g-3 mb-4">
        <Col sm={6} xl={2}><SummaryCard label="Assigned" value={summary.assigned} hint="Active work items" to="/work-queue" /></Col>
        <Col sm={6} xl={2}><SummaryCard label="Requests" value={summary.requests} hint="Visible active requests" to="/workflow-requests" /></Col>
        <Col sm={6} xl={2}><SummaryCard label="Experiments" value={summary.experiments} hint={data.notebook_enabled ? "Assigned or created" : "Notebook disabled"} to={data.notebook_enabled ? "/notebook" : null} /></Col>
        <Col sm={6} xl={2}><SummaryCard label="QC" value={summary.qc} hint="Pending / rerun" to="/qc-review" /></Col>
        <Col sm={6} xl={2}><SummaryCard label="Alerts" value={alertCount} hint="Inventory + notifications" to="/notifications" /></Col>
        <Col sm={6} xl={2}><SummaryCard label="Overdue" value={summary.overdue} hint="Needs attention" /></Col>
      </Row>}

      <Row className="g-4">
        {view.widgets.includes("assigned") && <Col xl={7}>
          <Card className="shadow-sm border-0 h-100">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-3">
                <h5 className="mb-0">Assigned work</h5>
                <Link to="/work-queue">Open queue</Link>
              </div>
              {visibleWork.length === 0 ? (
                <div className="text-muted">{t(data.assigned_work.length ? "No assigned work matches these filters. Clear the search or status filter to see your work." : "No active work is assigned to you. Ask your project administrator to assign work, or register a sample to get started.")}</div>
              ) : (
                <Table responsive hover size="sm" className="align-middle mb-0">
                  <thead><tr>{view.columns.map(key => <th scope="col" key={key}>{columnLabels[key]}</th>)}<th scope="col">{t("Next action")}</th></tr></thead>
                  <tbody>
                    {visibleWork.map((item) => (
                      <tr key={item.id}>
                        {view.columns.map(key => <td key={key} className={key === "due" && isPast(item.due_at) ? "text-danger fw-semibold" : ""}>{({ name: item.name, sample: item.sample_code || "—", status: <Badge bg={statusVariant(item.status)}>{item.status}</Badge>, qc: <Badge bg={statusVariant(item.qc_status)}>{item.qc_status}</Badge>, due: item.due_at ? new Date(item.due_at).toLocaleString() : "—" })[key]}</td>)}
                        <td><Button as={Link} size="sm" variant="outline-dark" to={workAction(item).to} aria-label={`${t(workAction(item).label)}: ${item.name} · ${item.sample_code || ""}`}>{t(workAction(item).label)}</Button></td>
                      </tr>
                    ))}
                  </tbody>
                </Table>
              )}
            </Card.Body>
          </Card>
        </Col>}

        <Col xl={5}>
          {(view.widgets.includes("overdue") || summary.overdue > 0) && <Card id="overdue" className="shadow-sm border-0 mb-4">
            <Card.Body>
              <h5>Overdue</h5>
              {data.overdue.length === 0 ? <div className="text-muted">Nothing overdue.</div> : data.overdue.map((item) => (
                <div key={item.key} className="border-top py-2">
                  <div className="d-flex justify-content-between gap-2"><Link to={item.to} className="fw-semibold">{item.name}</Link><Badge bg="danger">{item.type}</Badge></div>
                  <div className="small text-muted">{item.context}</div>
                  <div className="small text-danger">Due {new Date(item.due_at).toLocaleString()}</div>
                </div>
              ))}
            </Card.Body>
          </Card>}

          {view.widgets.includes("attention") && <Card className="shadow-sm border-0">
            <Card.Body>
              <div className="d-flex justify-content-between align-items-center mb-2"><h5 className="mb-0">Attention</h5><Link to="/notifications">Notifications</Link></div>
              <div className="d-flex gap-2 flex-wrap mb-3">
                <Badge bg="warning" text="dark">{summary.qc} QC</Badge>
                <Badge bg="danger">{summary.inventory_alerts} inventory alerts</Badge>
                <Badge bg="info">{summary.unread_notifications} unread</Badge>
              </div>
              {data.notifications.map((item) => (
                <div key={item.id} className="border-top py-2"><div className="fw-semibold">{item.title}</div><div className="small text-muted">{item.message}</div></div>
              ))}
            </Card.Body>
          </Card>}
        </Col>
      </Row>
    </div>
  );
}
