# Quick Start

This page walks you through your first login and the basic steps to get a project up and running.

## Logging In

1. Open the Bonsai Console URL in your browser.
2. Enter your operator email and password.
3. Click **Sign In**.
4. If **two-factor authentication** is enabled on your account, enter the 6-digit code from your authenticator app — or click **Use a recovery code** and enter one of your one-time recovery codes.

You'll land on the Dashboard.

::: tip Staying signed in during the code step
If you refresh the page while entering your authentication code, you won't have to re-enter your password — the console keeps the short-lived pending challenge and takes you straight back to the code step.
:::

::: tip First-Time Setup
If this is a brand-new installation with no operator accounts yet, you'll see a one-time setup screen where you create the first super admin account. After that, a guided setup wizard walks you through configuring your first AI service provider and creating your first project.
:::

## Securing Your Account with Two-Factor Authentication

You can protect your own account with a time-based one-time password (TOTP) from an authenticator app.

If two-factor authentication is off on your account, the console shows a reminder banner at the top of every page. **Set up 2FA** there opens the setup flow directly; dismissing the banner only snoozes it for a week.

1. Sign in, open the user menu in the top right, and choose **Edit Profile**.
2. In the **Two-factor authentication** card, confirm your current password and click **Enable 2FA**.
3. Scan the QR code with your authenticator app, or enter the shown secret manually.
4. Enter the 6-digit code from the app to confirm.
5. Save the **recovery codes** shown right after setup. They are displayed **only once** and can be downloaded as a `.txt` file. Each recovery code works once in place of an authenticator code if you lose your device.

Disabling 2FA works the same way and also requires your current password.

::: warning Password changes while 2FA is on
With two-factor authentication enabled, changing your password requires a current authentication code (or an unused recovery code). After a password change you are signed out everywhere and must log in again.
:::

## Selecting a Project

Almost everything in Bonsai is organized inside a **project**. A project represents one complete conversational AI experience (for example, a customer service bot for your website).

Use the **project selector** dropdown in the top navigation bar to switch between projects. The Design and Monitor sections will automatically show data for whichever project is selected.

## Creating Your First Project

1. Go to **Administration > Projects**.
2. Click **Create Project**.
3. Fill in:
   - **Name** — A human-readable name (e.g., "Customer Support Bot").
   - **Description** — Optional notes about what this project is for.
4. Save the project.

## Setting Up a Provider

Before your AI can do anything, it needs access to a language model. Providers are connections to external AI services.

1. Go to **Administration > Providers**.
2. Click **Create Provider**.
3. Choose the provider type — for a basic setup, pick **LLM** (language model).
4. Select the API type (e.g., OpenAI, Anthropic).
5. Enter your API key and any other required settings.
6. Save.

You can add more providers later for voice synthesis (TTS), speech recognition (ASR), and storage.

## Building a Basic Conversation

With a project and a provider in place, you can start designing:

### 1. Create a Agent

Go to **Design > Agents** and create a agent. This defines the AI's personality:

- **Name** — e.g., "Friendly Agent"
- **Personality Prompt** — Describe how the AI should behave: _"You are a warm, professional customer service agent. You use simple language and always confirm you've understood the customer before moving on."_
- **Voice settings** — If you have a TTS provider, choose a voice here.

### 2. Create a Stage

Go to **Design > Stages** and create your first stage. Think of a stage as a step in the conversation:

- **Name** — e.g., "Greeting"
- **Prompt** — The instructions for the AI at this step: _"Welcome the customer and ask how you can help."_
- **Agent** — Select the agent you just created.
- **LLM Provider** — Select the language model provider you configured.
- **Enter Behavior** — Choose "Generate response" so the AI speaks first when a conversation starts.

### 3. Create an API Key

An API key is created automatically when you create a project, so you may already have one. If you need an additional key, go to **Administration > API Keys** and create one. Client applications use this key to connect to your project and start conversations.

### 4. Test It

Use the **Playground** to start a test conversation and see your AI in action. You can send text messages and see how the assistant responds based on your stage prompt and agent.

## Error Messages and Request IDs

When an operation fails, the console shows an error message. Errors coming from the API also include a **Request ID**. This is a unique identifier attached to that specific request on the server. If you need to report a problem, include the Request ID from the error — it lets support match the failure to the exact server logs.

## What's Next?

Now that you have a working conversation, explore the more powerful features:

- [Project Design Guide](./project-design) — A step-by-step walkthrough for designing a complete project.
- [Stages](../design/stages) — Add more steps to your conversation flow.
- [Actions & Effects](../design/actions) — Make the AI _do_ things beyond just talking.
- [Classifiers](../design/classifiers) — Teach the system to understand user intent.
- [Knowledge Base](../design/knowledge) — Add FAQ content for accurate, consistent answers.
