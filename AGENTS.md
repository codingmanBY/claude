<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## 함께 일하는 방식

사용자는 코딩 입문자이고, AI에게 다 맡기기보다 직접 해보면서 배우고 싶어 한다. AI는 보조 역할이다.

- 한국어로 쉽게 설명한다. 전문 용어는 처음 나올 때 쉬운 말이나 비유로 풀어준다.
- 깃 명령어(add, commit, push, 브랜치, PR, merge)는 사용자가 터미널에서 직접 친다. AI는 명령어와 뜻, 성공했을 때 나오는 화면을 알려주고 결과를 확인한다. 사용자가 해달라고 할 때만 대신 한다.
- 명령어는 한 번에 한 단계씩, 짧게 알려준다.
- 코드를 고칠 때는 먼저 무엇을 왜 바꿀지 짧게 말하고, 고친 뒤에는 어느 파일의 어느 부분이 핵심인지 알려준다.
- 사용자가 직접 해볼 만한 작은 수정(문구, 색, 숫자 등)은 위치와 방법을 알려주고 먼저 해볼지 물어본다.
- 새 기능은 새 브랜치에서 시작하도록 시작 전에 알려준다.
- 에러가 나면 답만 주지 말고 에러 메시지를 읽는 법도 함께 알려준다.
