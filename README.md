# ♡ BirthdayVerse — A Universe Made of Memories & Magic

**BirthdayVerse** is a personalized birthday surprise web application that transforms ordinary birthday wishes into magical, interactive experiences.

Instead of sending a simple birthday message, creators can build a private digital birthday world filled with favourite songs, treasured photographs, videos, heartfelt letters, memories, and interactive surprises.

🌐 **Live Demo:** [BirthdayVerse](https://birthday-verse-five.vercel.app/)

---

## ✨ Features

### 🎁 Personalized Birthday Experiences
- Create personalized birthday experiences.
- Design unique birthday journeys for recipients.
- Add personal messages, letters, and memorable moments.
- Create an immersive birthday experience with magical animations.

### 🖼️ Memory Museum
- Upload photographs and videos.
- Build a visual collection of memorable moments.
- Add captions and personalized content.
- Preserve special memories in one interactive experience.

### 🎵 Music & Interactive Elements
- Upload favourite songs.
- Include music in personalized birthday experiences.
- Enjoy animated visual elements and magical interactions.
- Explore interactive birthday surprises.

### 🔐 Authentication & Privacy
- User registration and login using Supabase Authentication.
- Email verification.
- Forgot password and password recovery.
- Protected creator dashboard.
- Private recipient access.
- Secure session handling for protected experiences.

### 🎨 Magical User Experience
- Animated backgrounds and visual effects.
- Floating hearts, stars, and magical elements.
- Interactive envelope and birthday journey.
- Responsive design for different screen sizes.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Next.js 15 | Full-stack React framework |
| React | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling and responsive design |
| Supabase | Authentication, PostgreSQL and Storage |
| Prisma ORM | Database access and schema management |
| Vercel | Application deployment |

---

## 🏗️ Application Architecture

```text
                    BirthdayVerse
                          |
              +-----------+-----------+
              |                       |
         Creator Side             Recipient Side
              |                       |
       Authentication             Private Access
              |                       |
        Dashboard                Birthday Journey
              |                       |
       Create Experience         Memories & Media
              |                       |
       Manage Content            Songs & Letters
              |                       |
              +-----------+-----------+
                          |
                    Supabase
                          |
             +------------+------------+
             |            |            |
          Database    Authentication  Storage
             |
           Prisma
             |
         PostgreSQL
```

---

## 🚀 Getting Started

Follow these steps to run BirthdayVerse locally.

### 1. Clone the repository

```bash
git clone https://github.com/Shaikr786/BirthdayVerse.git
```

### 2. Navigate to the project

```bash
cd BirthdayVerse
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env.local` file in the project root.

Add the following variables:

```env
DATABASE_URL="YOUR_DATABASE_CONNECTION_STRING"
DIRECT_URL="YOUR_DIRECT_DATABASE_CONNECTION_STRING"

NEXT_PUBLIC_SUPABASE_URL="YOUR_SUPABASE_PROJECT_URL"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR_SUPABASE_ANON_KEY"

SUPABASE_SERVICE_ROLE_KEY="YOUR_SUPABASE_SERVICE_ROLE_KEY"

RECIPIENT_SESSION_SECRET="YOUR_RANDOM_SECRET_AT_LEAST_32_CHARACTERS"

AUTH_SECRET="YOUR_AUTH_SECRET"

NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

**Important:**
- Replace placeholders with your own configuration values.
- Never commit `.env.local` or actual credentials to GitHub.
- Keep service-role keys and session secrets server-side.
- Use `.env.example` as a template without actual credentials.

### 5. Configure Supabase

Create a Supabase project and configure:

- PostgreSQL database connection.
- Supabase Authentication.
- Email verification.
- Authentication redirect URLs.
- Storage for application media.

For local development, allow:

```text
http://localhost:3000/**
```

### 6. Set up the database

Generate the Prisma client:

```bash
npx prisma generate
```

Apply existing migrations to your development database:

```bash
npx prisma migrate dev
```

### 7. Start the development server

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

---

## 📦 Production Build

To create an optimized production build:

```bash
npm run build
```

To run the production build locally:

```bash
npm start
```

---

## ☁️ Deployment

BirthdayVerse is deployed using **Vercel**.

To deploy your own instance:

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Configure the required environment variables in Vercel.
4. Configure Supabase production Site URL and Redirect URLs.
5. Deploy the application.

Production URL: [https://birthday-verse-five.vercel.app/](https://birthday-verse-five.vercel.app/)

---

## 🔒 Security Notes

- Never expose Supabase service-role credentials.
- Keep environment files out of version control.
- Use protected authentication sessions.
- Configure private media access appropriately.
- Restrict authentication redirect URLs to trusted application domains.
- Never commit personal photographs, videos, letters, or recipient information.

---

## 💡 Project Motivation

Birthdays are about more than wishes. They are about memories, emotions, relationships, and the little moments that make people special.

BirthdayVerse was created to turn those feelings into an interactive digital experience — a little universe someone can revisit and remember.

**Because some people deserve a little universe.** ♡

---

## 👩‍💻 Developer

**Reshma Shaik**

- GitHub: [@Shaikr786](https://github.com/Shaikr786)
- Project: [BirthdayVerse](https://birthday-verse-five.vercel.app/)

---

*Built with creativity, technology, and a little bit of magic. ✨*
