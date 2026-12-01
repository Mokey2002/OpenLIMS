import pytest
from django.contrib.auth.models import Group
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from projects.models import Project

User = get_user_model()

pytestmark = pytest.mark.django_db


@pytest.fixture
def admin_user():
    user = User.objects.create_user(username="admin1", password="pass123")
    group, _ = Group.objects.get_or_create(name="admin")
    user.groups.add(group)
    return user


@pytest.fixture
def member_user():
    return User.objects.create_user(username="member1", password="pass123")


@pytest.fixture
def other_user():
    return User.objects.create_user(username="other1", password="pass123")


@pytest.fixture
def project(member_user):
    p = Project.objects.create(name="Project A", code="PA")
    p.members.add(member_user)
    return p


def auth_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def test_admin_can_see_all_projects(admin_user, project):
    client = auth_client(admin_user)
    response = client.get("/api/projects/")
    assert response.status_code == 200
    data = response.json()
    results = data["results"] if "results" in data else data
    assert len(results) >= 1


def test_member_sees_only_assigned_projects(member_user, project):
    client = auth_client(member_user)
    response = client.get("/api/projects/")
    assert response.status_code == 200
    data = response.json()
    results = data["results"] if "results" in data else data
    assert any(p["id"] == project.id for p in results)


def test_non_member_cannot_see_unassigned_project(other_user, project):
    client = auth_client(other_user)
    response = client.get("/api/projects/")
    assert response.status_code == 200
    data = response.json()
    results = data["results"] if "results" in data else data
    assert all(p["id"] != project.id for p in results)


def test_tech_role_does_not_grant_access_to_unassigned_projects():
    tech = User.objects.create_user(username="peter", password="pass123")
    tech_group, _ = Group.objects.get_or_create(name="tech")
    tech.groups.add(tech_group)

    assigned = Project.objects.create(name="Assigned Project", code="ASSIGNED")
    hidden = Project.objects.create(name="Hidden Project", code="HIDDEN")
    assigned.members.add(tech)

    response = auth_client(tech).get("/api/projects/")

    assert response.status_code == 200
    data = response.json()
    results = data["results"] if "results" in data else data
    ids = {item["id"] for item in results}
    assert assigned.id in ids
    assert hidden.id not in ids


def test_my_work_projects_follow_the_same_access_rules_as_the_project_list(
    admin_user, member_user, other_user, project,
):
    unassigned = Project.objects.create(name="Project B", code="PB")

    for user, expected in [(admin_user, [project.pk, unassigned.pk]), (member_user, [project.pk]), (other_user, [])]:
        client = auth_client(user)
        listed = client.get("/api/v1/projects/")
        my_work = client.get("/api/v1/my-work/")

        assert listed.status_code == my_work.status_code == 200
        assert [row["id"] for row in listed.data["results"]] == expected
        assert [row["id"] for row in my_work.data["projects"]] == expected
