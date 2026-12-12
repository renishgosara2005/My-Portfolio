# Owner Action Checklist (`OWNER-TODO.md`)

Every item below requires confirmation or action from **Gosara Renish** because the agent would not invent facts, credentials, or unverified claims.

## 1. Urgent Security
- [ ] **Rotate exposed mail credentials immediately**: Confirm both the SMTPJS `SecureToken` and the commented ElasticEmail `Username` / `Password` that were public in the legacy `My-Portfolio-main/assects/js/script.js` have been revoked and rotated. (Do not commit the legacy folder publicly.)

## 2. Profile, Location & Contact
- [ ] **Location**: Add your city/region in `assets/js/data.js` (`owner.location` and `owner.locationDisplay`).
- [ ] **Phone visibility**: Confirm in `assets/js/data.js` whether `+91 901 684 1284` should remain public.
- [ ] **Portrait image**: Replace `assets/img/portrait-440.jpg` (cropped/resized from the legacy Statue of Unity photo) with a clear portrait photo if desired, and convert to WebP if you install `cwebp` or ImageMagick locally.
- [ ] **Optional Form Endpoint**: Leave `meta.contactEndpoint` empty to use `mailto:` / `wa.me` / Copy, or paste your own static-form endpoint URL (e.g., Formspree/worker) if you want silent POST submission.

## 3. Education & Experience Accuracy
- [ ] **Education clarification**: Legacy `index.html` listed both `Diploma Qualification` and `D2D Qualification` with identical `B & B Institute of Technology (Aug 2021 – Jun 2024)` dates, while the About section mentioned a `"degree in Python Developing from Gujarat Technical University"`. Update `education` in `assets/js/data.js` with your exact D2D / B.E. / GTU details and remove or link `"Watch a result"` to actual verified documents if you want them public.

## 4. Projects & Skills Verification
For each project in `assets/js/data.js` (`projects`), confirm:
1. **Correct GitHub repo & scope**:
   - `Better Breathe` (`betterbreathe.app`) — confirm project type (client work vs personal), your exact role, problem, and measurable outcome (`Better-Breathe` repo matches)
   - `Play Pal` (`playpalsports.com`) — currently points to `Bubble-Game-`; confirm correct repo, role, type, and outcome
   - `Charlotte Simmons` (`charlotte-simmons.betterbreathe.app`) — currently points to `Calculator-JS`; confirm correct repo, role, type, and outcome
   - `Whitestork Web` (`whitestorksoft.com`) — currently points to `Drum-kit-`; confirm correct repo, role, type, and outcome
   - `Test Routes` (`testroutes.co.uk`) — currently points to `StonePaperScissors`; confirm correct repo, role, type, and outcome
   - `Crypto Cloud Expo Dubai` (`cryptocloudexpo.com`) — currently points to `TicTacToe`; confirm correct repo, role, type, and outcome
   - `Raptor` (`Raptor` repo) — template customisation (live link currently points to Colorlib demo); confirm what you customised and outcome
   - `Wexim` (`Wexim` repo) — template customisation; confirm whether `wexim.vercel.app` is your live deployment and what you customised
2. **Project type**: Label each honestly as `Client work`, `Template customisation`, or `Learning project` (`Wexim` also needs confirmation of `wexim.vercel.app` vs vendor demo).
3. **Role, problem, and outcome**: Fill in `role`, `problem`, and `outcome` for each project.
4. **Skill attachments**: Attach `Python`, `Sass`, `Data Structures & Algorithms`, and `React` to the projects that prove them (or add those repos to `projects`) so evidence-based levels (`Strong` = 3+, `Working` = 1–2, `Learning` = 0) update automatically. Example entry to append to `projects` in `assets/js/data.js`:
   ```js
   {slug:"my-react-app",partNo:"PRJ-009",title:"My React App",type:"Personal project",typeBadge:"Personal Project",role:"Front-end Developer",roleDisplay:"Front-end Developer",year:"2025",featured:true,lensPriority:{recruiter:2,engineer:2,client:2},summary:"Short one-line summary.",problem:"What problem it solves.",whatIDid:"What you built.",stack:["React","Sass","JavaScript"],outcome:"Measurable result.",repo:"https://github.com/renishgosara2005/...",repoNote:"",live:"https://...",liveNote:""}
   ```
5. **Professional skills**: Supply concrete examples for Creativity, Communication, Problem Solving, and Teamwork.

## 5. Rebuild Workflow
After editing `assets/js/data.js`:
```sh
node tools/render.mjs
node tools/verify.mjs
```
