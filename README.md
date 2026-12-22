# Haimantika’s portfolio

## Publish the redesign

The repository still serves a static site from docs with haimantika.com in docs/CNAME. The new builder uses Node and Markdown. The old Hugo theme and config are retained for reference. Running Hugo will overwrite the new site.

1. Review the profile, current employer and dates in content/work/_index.md, résumé link, and featured items. The biography is based on the existing site.
2. Push the local branch with `git push -u origin codex/portfolio` and open a pull request into main. Check the Portfolio build and review the diff. The first build is already included in docs.
3. Merge when ready. If Pages currently serves main /docs, that merge can put the redesign live immediately. To automate future edits, select **Settings → Pages → Build and deployment → Source → GitHub Actions**. Run **Actions → Portfolio → Run workflow** on main if the first deployment failed before the switch. Keep the custom domain and DNS unchanged.
4. Check the homepage, /work/, /talks/page/2/, /sitemap.xml and HTTPS. Submit the sitemap in Search Console if available. To roll back the initial migration, revert the merge and restore the previous Pages source. For a later content mistake, revert that edit on main.

## Update from GitHub

Edit content/profile.yml for the homepage role, bio, links and featured filenames without .md. Edit content/work/_index.md for employment history. Use the pencil icon and commit to main or merge a pull request. With Actions enabled, each main update rebuilds the deployed site, including its metadata, feeds and sitemap. Generated HTML in the repository stays at the last manual build.

For a new article choose **Add file → Create new file** and use a path like content/articles/my-post.md. Use lowercase letters, digits and hyphens. Keep filenames stable for old links. Paste this template and replace the sample values.

```md
---
title: "A guide to writing your first demo"
description: "How I choose a use case and plan the live walkthrough."
date: 2026-12-01
---

Write the article here in Markdown.
```

For projects, copy content/projects/nomado.md and change the title, description, tryUrl and codeUrl. Omit unavailable links. For talks, copy content/talks/talk10.md and change dateMonthYear, link, title, description and optional image. Add images to docs/images and reference them as /images/filename.jpg. Quote YAML values containing a colon followed by a space. Only publish trusted Markdown because it can include HTML.

When retiring a page, remove its generated docs folder too and add a redirect to the map at the end of build.mjs. Update any featured filename first.

## Local preview or manual deployment

Use Node 24 or newer and Python 3. Run from the repository root.

```sh
npm ci
npm run build
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Visit http://127.0.0.1:8000/ and rebuild after edits. For manual main /docs publishing, commit regenerated docs alongside content changes and omit the Pages workflow. The stylesheet and portrait live directly in docs. The templates and structured data live in build.mjs.
