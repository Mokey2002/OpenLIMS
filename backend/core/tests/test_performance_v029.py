from datetime import timedelta

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group
from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from inventory.models import InventoryAlert
from notifications.models import Notification
from projects.models import Project
from results.models import WorkItem
from samples.models import Sample


User = get_user_model()


class PerformanceV029Tests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            username="performance-director",
            password="test-password",
            is_staff=True,
            is_superuser=True,
        )
        self.client = APIClient()
        self.client.force_authenticate(self.user)
        self.project = Project.objects.create(name="Performance Project", code="PERF")
        self.project.members.add(self.user)

    def test_my_work_response_is_bounded_while_counts_cover_all_records(self):
        past_due = timezone.now() - timedelta(hours=1)
        for index in range(25):
            sample = Sample.objects.create(
                sample_id=f"PERF-{index:03d}",
                project=self.project,
                created_by=self.user,
            )
            WorkItem.objects.create(
                sample=sample,
                name=f"Performance work {index}",
                work_type=f"PERF-{index}",
                assigned_to=self.user,
                created_by=self.user,
                status=WorkItem.STATUS_PENDING,
                due_at=past_due if index < 20 else None,
            )

        for index in range(7):
            Notification.objects.create(
                user=self.user,
                title=f"Notification {index}",
                message="Performance notification",
            )

        InventoryAlert.objects.create(
            alert_type=InventoryAlert.TYPE_REORDER,
            message="Performance alert",
            status=InventoryAlert.STATUS_OPEN,
            deduplication_key="performance-v029-alert",
        )

        response = self.client.get("/api/v1/my-work/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["summary"]["assigned"], 25)
        self.assertEqual(response.data["summary"]["overdue"], 20)
        self.assertEqual(response.data["summary"]["unread_notifications"], 7)
        self.assertEqual(response.data["summary"]["inventory_alerts"], 1)
        self.assertEqual(len(response.data["assigned_work"]), 12)
        self.assertEqual(len(response.data["overdue"]), 8)
        self.assertEqual(len(response.data["notifications"]), 5)

    def test_session_bootstrap_combines_shell_state(self):
        Notification.objects.create(
            user=self.user,
            title="Unread",
            message="Unread notification",
        )
        Notification.objects.create(
            user=self.user,
            title="Read",
            message="Read notification",
            is_read=True,
        )

        response = self.client.get("/api/v1/session/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["username"], self.user.username)
        self.assertEqual(response.data["unread_notification_count"], 1)
        self.assertIn("notebook", response.data["feature_flags"])
        self.assertIn("registry", response.data["feature_flags"])

    def test_my_work_lists_up_to_six_projects_even_without_assigned_work(self):
        Project.objects.bulk_create([
            Project(name=f"Study {index}", code=f"STUDY-{index}") for index in range(6)
        ])

        response = self.client.get("/api/v1/my-work/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["summary"]["assigned"], 0)
        self.assertEqual(
            [project["code"] for project in response.data["projects"]],
            [self.project.code, "STUDY-0", "STUDY-1", "STUDY-2", "STUDY-3", "STUDY-4"],
        )

    def test_session_bootstrap_returns_tech_username_and_role(self):
        tech = User.objects.create_user(username="peter", password="test-password")
        tech_group, _ = Group.objects.get_or_create(name="tech")
        tech.groups.add(tech_group)
        client = APIClient()
        client.force_authenticate(tech)

        response = client.get("/api/v1/session/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["user"]["username"], "peter")
        self.assertIn("tech", response.data["user"]["roles"])

    def test_pagination_uses_50_rows_by_default_and_allows_200(self):
        Notification.objects.bulk_create(
            [
                Notification(
                    user=self.user,
                    title=f"Notification {index}",
                    message="Pagination performance",
                )
                for index in range(60)
            ]
        )

        default_response = self.client.get("/api/v1/notifications/")
        large_response = self.client.get("/api/v1/notifications/?page_size=200")

        self.assertEqual(default_response.status_code, 200)
        self.assertEqual(default_response.data["count"], 60)
        self.assertEqual(len(default_response.data["results"]), 50)
        self.assertIsNotNone(default_response.data["next"])

        self.assertEqual(large_response.status_code, 200)
        self.assertEqual(large_response.data["count"], 60)
        self.assertEqual(len(large_response.data["results"]), 60)
        self.assertIsNone(large_response.data["next"])

    def test_performance_endpoints_require_authentication(self):
        anonymous = APIClient()
        self.assertEqual(anonymous.get("/api/v1/session/").status_code, 401)
        self.assertEqual(anonymous.get("/api/v1/my-work/").status_code, 401)
