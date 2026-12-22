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

## Automatic social updates

After deploying with GitHub Actions, use **Settings → Secrets and variables → Actions**. Never put tokens in content files. Configure either or both sources.

- **X** — Set secret `X_BEARER_TOKEN` for an app with [user posts access](https://docs.x.com/x-api/posts/timelines/introduction). The account is HaimantikaM. Check your API billing limits before enabling. Each run looks up the public account and requests up to 100 recent posts excluding replies and reposts.
- **LinkedIn** — With approved [Posts API](https://learn.microsoft.com/en-us/linkedin/marketing/community-management/shares/posts-api) access including r_member_social, set secrets `LINKEDIN_TOKEN` (member access token) and `LINKEDIN_PERSON_URN` (urn:li:person:YOUR_ID). Set repository variable `LINKEDIN_VERSION` to a supported YYYYMM version. Renew expiring credentials and update versions. The importer requests the latest 50 posts and checks ownership, public visibility and publication status.
- **LinkedIn alternative** — If your publishing tool exports published posts, configure a trusted HTTPS JSON endpoint as secret `LINKEDIN_FEED_URL`. This overrides the direct LinkedIn API. The tool must supply an array in this format, including accurate visibility and authorship. This only covers posts exported by the tool.

```json
[{"author":"haimantika-mitra","public":true,"date":"2026-01-01T12:00:00Z","text":"I spoke at Demo Day","url":"https://www.linkedin.com/posts/example"}]
```

Run **Actions → Portfolio → Run workflow** on main. Inspect sync logs and /activity/. The scheduled run checks every six hours. Actions must be allowed to commit content/social.json to main. Check branch protections before enabling. A failed source produces a workflow failure notice while the other source can still publish. Missing credentials disable that source.

The homepage displays the latest three matches. Category pages show imported excerpts linked to the original posts. Rules in sync.mjs recognize common announcements. They can miss activity or misclassify posts. Use #talk, #article, #project or #portfolio for explicit signals and #noportfolio to exclude before import. For duplicate detection the importer compares URLs and matching excerpts within seven days. This is a recent-post importer, not a historical archive.

Excerpts are committed to public Git history. Source edits, deletions and changes in visibility do not propagate. To unpublish an entry, keep its URL, replace its title with an empty string and add "hidden": true in content/social.json. This removes the published entry after redeployment but does not erase past commits.

Edit `content/writing.yml` to update the publisher links on the homepage and Articles page. The featured project uses the tryUrl in its Markdown file when available.

## Public profile refresh

Every six hours the sync job also runs `node refresh.mjs` with Chrome installed. It updates content/public.json from public GitHub repositories (excluding forks, archives and profile sites), Entire author posts and DigitalOcean tutorials. No social token is required for these sources. Check workflow warnings if a publisher changes its layout or blocks automated requests. The last successful data for each unavailable source is retained. Run `npm run build` after a local refresh. Selected links stay in content/writing.yml.

Edit story and speakerBio in content/profile.yml for the expanded introduction and downloadable speaker kit. The /now/ page, project stats and search index come from the same data as the main pages. Search opens with Ctrl+K, Cmd+K or the header button.
