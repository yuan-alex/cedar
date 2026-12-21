# Commit messages and pull request titles

Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) for all commit messages and pull request titles in this repository.

- Write each commit subject and PR title as `<type>: <description>` or `<type>(<scope>): <description>`.
- Choose a type that describes the change, such as `feat`, `fix`, `docs`, `refactor`, `test`, or `chore`.
- For breaking changes, put `!` before the colon in the PR title. In commits, use `!` or a `BREAKING CHANGE:` footer.

Examples

- `feat(chat): add OpenCode Go support`
- `fix: validate the selected model before regenerating`
