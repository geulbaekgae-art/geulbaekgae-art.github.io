# 글백개의 Econ Daily English

> 매일 아침 경제 뉴스로 배우는 실전 영어 노트

- 블로그 주소: https://geulbaekgae-art.github.io/
- 첫 글: Issue 32 — [[경제영어] 중국 희토류 수출 제한 vs 미국 반도체법, 트럼프 "무역전쟁 우려" | 미·중 휴전 6개월 연장 (Econ Daily #32)](https://geulbaekgae-art.github.io/posts/issue-32.html)

## 구성

이 블로그는 GitHub Actions 워크플로 없이 **순수 정적 사이트**(HTML/CSS + `.nojekyll`)를
`main` 브랜치 루트(`/`)에서 그대로 서빙합니다.

```
.
├── .nojekyll            # GitHub Pages가 Jekyll 처리 없이 정적 파일을 그대로 서빙
├── index.html           # 블로그 홈 (소개 + 태그 필터 + Issue 카드 목록)
├── posts/
│   └── issue-32.html    # Issue 32 본문
├── assets/
│   ├── style.css        # 공통 스타일 (라이트/다크 자동, 반응형)
│   ├── app.js           # 다크 모드 토글 + 태그 필터
│   ├── favicon.svg
│   ├── chart32.png      # Issue 32 대표 차트
│   └── pg1.png          # Issue 32 1쪽 미리보기
├── posts.json           # 발행된 Issue 인덱스 (자동 발행·미니앱 연동용)
├── rss.xml              # RSS 2.0 피드
├── sitemap.xml          # 사이트맵
└── robots.txt
```

## 새 Issue 발행 방법

매 호의 `content.py`가 최종 원본입니다. Issue `N`을 발행할 때는 아래 순서로 진행합니다.

1. **에셋 복사** — 해당 차트를 `assets/chart{N}.png`로, 1쪽 미리보기를 `assets/pg{N}.png`로 복사합니다.
2. **본문 페이지 추가** — `posts/issue-32.html`을 복사해 `posts/issue-{N}.html`로 저장하고,
   아래 항목을 새 호 내용으로 교체합니다.
   - `<title>`, `<meta name="description">`, `canonical`, Open Graph / Twitter / JSON-LD
   - 머리말(제목·날짜·레벨·인용), 차트, 3줄 요약, 영·한 대조 4문단, 어휘 10개, 표현 4개, 한 줄, 토론 질문, 1쪽 미리보기, 출처, 태그
3. **홈 갱신** — `index.html`의 `#postList`에 새 Issue 카드를 **가장 위에** 추가하고,
   `data-tags`(필터 태그: 경제영어 · 무역·통제 · 반도체), `.feed-count` 숫자를 맞춥니다.
4. **인덱스 갱신** — `posts.json`의 `posts` 배열 앞에 새 항목을 추가하고 `updated`를 고칩니다.
   `rss.xml`에 `<item>`을 추가하고 `lastBuildDate`를 갱신합니다.
   `sitemap.xml`에 새 페이지 URL을 추가합니다.
5. **커밋 · 푸시** — `main`에 push하면 1~2분 안에 `https://geulbaekgae-art.github.io/`에 반영됩니다.

## 원칙

- 공개 저장소입니다. 실명·회사·지역·개인 이메일 등 개인정보를 파일과 커밋 작성자에 남기지 않습니다.
  커밋 작성자는 `geulbaekgae <geulbaekgae@users.noreply.github.com>`을 사용합니다.
- 본문은 공개 사실과 수치만 참고해 새로 쓴 문장으로 작성하고, 출처를 밝힙니다.
- 모든 페이지는 라이트/다크 모드 자동(`prefers-color-scheme`)이며 390px 휴대폰부터 1280px 데스크톱까지 가로 스크롤이 없어야 합니다.

© 2026 글백개 · Econ Daily English
