# Operators & Roles

The **Operators** view is where you manage the team members who have access to the Bonsai Console.

## Operator Accounts

Each operator has:
- **Email** — Used for logging in.
- **Name** — Display name.
- **Roles** — One or more roles that determine what they can see and do.

### Creating an Operator

Go to **Administration > Operators** and click **Create Operator**. Fill in the email, name, and password, then assign one or more roles.

## Roles

Roles control what an operator can access. Each role comes with a set of permissions.

| Role | Access Level |
|---|---|
| **Super Admin** | Full access to everything — all features and settings |
| **Content Manager** | Create and edit projects, agents, stages, classifiers, transformers, tools, knowledge, providers, and API keys |
| **Support** | View projects and conversations, manage users and issues |
| **Developer** | Read-only access to most resources plus system configuration |
| **Viewer** | Read-only access to most resources |

### Choosing the Right Role

- Give **Super Admin** only to team leads or platform operators.
- Give **Content Manager** to people who design and maintain conversations.
- Give **Support** to customer service team members who need to review conversations and handle issues.
- Give **Developer** to technical staff who need to inspect configurations.
- Give **Viewer** to stakeholders who need to see what's configured but shouldn't change anything.

## Permissions

Behind the scenes, each role grants a set of permissions following the `entity:action` pattern. For example:

| Entity | Permissions |
|---|---|
| **Project** | `project:read`, `project:write`, `project:delete` |
| **Stage** | `stage:read`, `stage:write`, `stage:delete` |
| **Conversation** | `conversation:read`, `conversation:write`, `conversation:delete` |
| **Provider** | `provider:read`, `provider:write`, `provider:delete` |
| **Audit** | `audit:read` |
| **Migration** | `migration:export`, `migration:import` |
| **System** | `system:config` |

You don't need to manage permissions individually — they're determined by the assigned role(s).

## Two-Factor Authentication

Operators can optionally protect their accounts with a time-based one-time password (TOTP) from an authenticator app. Each operator enables it themselves — from the user menu in the top right, choose **Edit Profile** and use the **Two-factor authentication** card. See [Quick Start](../guide/getting-started#securing-your-account-with-two-factor-authentication) for the step-by-step.

At sign-in, an operator with 2FA enabled enters their password first, then a 6-digit code from the authenticator app. A **Use a recovery code** link lets them sign in with a one-time recovery code if the device is lost.

### Resetting 2FA for an Operator

When an operator has lost both their authenticator app and their recovery codes, an operator with operator-management permissions (`operator:write`, held by Super Admin) can reset their second factor:

1. Go to **Administration > Operators** and open the operator.
2. In the **Two-factor authentication** card, click **Reset 2FA** and confirm.

This clears the TOTP secret and all recovery codes, and **logs out all of that operator's outstanding sessions**. The operator then sets 2FA up again from their own profile (or simply signs in with just a password until they do). The operator's **Two-factor Authentication** metadata row shows whether 2FA is currently Enabled or Disabled.

::: warning Resetting passwords clears 2FA
Changing an operator's password from the admin edit view also clears two-factor authentication and signs out all of that operator's sessions. Warn the operator before doing it for them.
:::

## Initial Setup

When Bonsai is first installed with no operator accounts, a one-time setup screen appears where you create the first super admin. This endpoint is disabled as soon as the first operator is created.

## Tips

- **Follow least privilege** — Give each person only the access they need.
- **Use descriptive names** — When you have many operators, clear names make audit logs easier to read.
- **Review access periodically** — Remove accounts for people who no longer need access.
- **Encourage 2FA** — Ask everyone with write access to enable two-factor authentication on their profile.
