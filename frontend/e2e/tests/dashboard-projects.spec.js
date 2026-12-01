const { test, expect } = require("@playwright/test");

const director = { id: 1, username: "director", roles: ["admin"] };
const project = { id: 17, code: "STORAGE-01", name: "Cold storage validation", sample_count: 3, member_usernames: [] };
const emptyWork = {
  summary: { assigned: 0, requests: 0, experiments: 0, qc: 0, inventory_alerts: 0, unread_notifications: 0, overdue: 0 },
  projects: [project],
  assigned_work: [], overdue: [], notifications: [], notebook_enabled: true,
};

async function mockDirector(page, { signedIn = true, sampleResponse } = {}) {
  await page.route("**/api/**", async route => {
    const path = new URL(route.request().url()).pathname;
    if (path.endsWith("/ui-settings/")) {
      return route.fulfill({ json: { ui_language: "en", assistant_helper_enabled: false } });
    }
    if (path.endsWith("/auth/csrf/")) {
      return route.fulfill({ json: {}, headers: { "Set-Cookie": "csrftoken=dashboard-test; Path=/" } });
    }
    if (path.endsWith("/auth/login/")) {
      signedIn = true;
      return route.fulfill({ json: { user: director } });
    }
    if (path.endsWith("/session/")) {
      return signedIn
        ? route.fulfill({ json: { user: director, feature_flags: {} } })
        : route.fulfill({ status: 401, json: { detail: "Sign-in required" } });
    }
    if (path.endsWith("/me/")) return route.fulfill({ json: director });
    if (path.endsWith("/my-work/")) return route.fulfill({ json: emptyWork });
    if (path.endsWith("/samples/") && sampleResponse) return sampleResponse(route);
    if (path.endsWith("/projects/")) return route.fulfill({ json: { count: 42, results: [project] } });
    return route.fulfill({ json: [] });
  });
}

test("director can open projects from the sign-in landing page with no assigned work", async ({ page }) => {
  await mockDirector(page, { signedIn: false });
  await page.goto("/login");
  await page.getByRole("button", { name: "Login as Director", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  const projects = page.getByRole("region", { name: "Projects", exact: true });
  await expect(projects.getByRole("link", { name: project.name })).toHaveAttribute("href", `/projects/${project.id}`);
  await expect(projects.getByRole("link", { name: "View all projects" })).toHaveAttribute("href", "/projects");
});

test("Dashboard shows server-authorized projects before a slow samples request finishes", async ({ page }) => {
  let finishSamples;
  const gate = new Promise(resolve => { finishSamples = resolve; });
  await mockDirector(page, { sampleResponse: async route => {
    await gate;
    return route.fulfill({ status: 503, json: { detail: "Samples temporarily unavailable" } });
  } });
  const projects = page.getByRole("region", { name: "Projects", exact: true });
  try {
    await page.goto("/dashboard");
    await expect(projects.getByRole("link", { name: project.name })).toBeVisible();
    await expect(page.getByRole("link", { name: /Visible Projects/ })).toContainText("42");
  } finally {
    finishSamples();
  }
  await expect(page.getByText("Could not load all dashboard data.")).toBeVisible();
  await expect(projects.getByRole("link", { name: project.name })).toBeVisible();
});
