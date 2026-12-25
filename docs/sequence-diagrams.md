# 시퀀스 다이어그램

Rizer의 주요 흐름입니다. 구성 설명은 [아키텍처](ARCHITECTURE.md)에 있고, 여기서는 시간 순서로 그립니다.

| # | 흐름 | 주로 보는 코드 |
|---|---|---|
| 1 | 공개 사이트 조회와 저장 후 갱신 | `apps/web/src/shared/api/server.ts`, `apps/admin/src/server/revalidate.ts` |
| 2 | 아카이브 검색(redux-saga) | `apps/web/src/features/filter-archive/model/saga.ts` |
| 3 | 원본 업로드와 딥줌 타일 생성 | `apps/admin/src/_pages/artifact-editor/api/upload-actions.ts` |
| 4 | 초안 미리보기와 편집 충돌 막기 | `packages/domain/src/preview.ts`, `apps/admin/src/server/artifacts/repository.ts` |
| 5 | 오프라인 대체(전시실 사본, 관리 화면 읽기 전용 데모 모드) | `apps/web/src/shared/api/server.ts`, `apps/admin/src/db/server.ts` |
| 6 | 딥줌 뷰어와 안내 투어 | `apps/web/src/_pages/artifact/ui/deep-zoom-viewer.tsx`, `features/annotation-tour` |
| 7 | 정적 데모 빌드와 배포 | `apps/*/scripts/build-static.mts`, `.github/workflows/deploy.yml` |

## 1. 공개 사이트 조회와 저장 후 갱신

관리 화면(`apps/admin`)이 데이터의 주인이고, 공개 사이트(`apps/web`)는 공개 API를 캐시해 읽습니다.

```mermaid
sequenceDiagram
    actor 방문자
    actor 큐레이터
    participant 웹 as 공개 사이트<br/>(서버 컴포넌트, 'use cache' + cacheTag)
    participant 공개API as admin /api/public/artifacts
    participant 관리 as 관리 화면 (서버 액션)
    participant DB as PostgreSQL
    participant 갱신 as web /api/revalidate

    방문자->>웹: /artifacts/excalibur
    alt 캐시에 있음
        웹-->>방문자: 캐시된 화면
    else
        웹->>공개API: GET (locale)
        공개API->>DB: 공개 상태의 유물만
        공개API->>공개API: 스토리지 키를 공개 주소로, 영어판은 시드 그대로인 필드만 번역
        공개API-->>웹: 유물, 주석
        웹-->>방문자: 화면
    end
    큐레이터->>관리: 해설·주석 저장
    관리->>DB: 저장
    관리->>갱신: notifyWeb([slug]) (Bearer 비밀값)
    갱신->>갱신: 시간 차 없는 비교로 비밀값 확인
    갱신->>웹: 해당 캐시 태그 비우기
    Note over 관리: 알리지 못하면 성공 안내에 "아직 반영되지 않았다"를 덧붙임
    Note over 웹: 다음 방문부터 새 내용
```

## 2. 아카이브 검색 (redux-saga)

```mermaid
sequenceDiagram
    actor 방문자
    participant 화면 as 아카이브 화면
    participant 스토어 as Redux 스토어<br/>(archive 슬라이스)
    participant 사가 as archiveSaga
    participant 검색API as web /api/search<br/>(IP마다 분당 120번, 'use cache' + cacheTag)
    participant 공개API as admin /api/public/artifacts<br/>(IP마다 분당 120번)

    방문자->>화면: 검색어 입력
    화면->>스토어: queryChanged({ q })
    스토어->>사가: takeLatest
    사가->>사가: 300ms 기다림 (그사이 새 입력이 오면 이전 작업 취소)
    사가->>검색API: requestArtifacts(조건, limit 24) (RTK Query)
    alt 같은 조건을 캐시에 둔 적이 있음
        검색API-->>사가: 캐시의 결과 (DB까지 가지 않음)
    else 처음이거나 저장으로 태그가 비워짐
        검색API->>공개API: 서버끼리의 비밀값(Bearer)으로 요청 (요청 제한 제외)
        공개API-->>검색API: 결과, 전체 개수
        검색API-->>사가: 결과 (태그를 달아 보관)
    end
    사가->>스토어: fetchSucceeded
    사가->>화면: 주소를 조건과 맞춤 (replaceState)
    방문자->>화면: 전시실·종류·정렬 버튼
    화면->>스토어: queryChanged (기다리지 않고 바로 읽음)
    방문자->>화면: "더 보기" (여러 번 눌러도)
    화면->>스토어: moreRequested
    스토어->>사가: takeLeading (한 번만)
    사가->>검색API: offset = 보이는 개수
    검색API-->>사가: 다음 묶음
    사가->>스토어: moreSucceeded (그사이 조건이 바뀌었으면 버림)
```

## 3. 원본 업로드와 딥줌 타일 생성

```mermaid
sequenceDiagram
    actor 큐레이터
    participant 업로더 as ImageUploader<br/>(관리 화면)
    participant 액션 as requestUploadAction /<br/>processUploadAction
    participant 스토리지 as Vercel Blob (또는 R2)
    participant 타일 as tileAndUpload<br/>(packages/tiles, sharp)
    participant DB as PostgreSQL
    participant 웹 as 공개 사이트

    큐레이터->>업로더: 원본 고르기
    업로더->>액션: requestUploadAction(형식, 크기)
    액션->>액션: 편집 권한(게스트는 읽기 전용), JPG·PNG·WebP·TIFF, 80MB 이하
    alt 서명된 주소를 줄 수 있음
        액션-->>업로더: presigned PUT 주소
        업로더->>스토리지: 원본 직접 업로드 (진행률 표시)
        업로더->>액션: processUploadAction(key)
        액션->>스토리지: 원본의 실제 크기 확인 (80MB를 넘으면 거절)
        액션->>스토리지: 원본 읽기
        액션->>타일: 510px WebP DZI 피라미드(긴 변 6000px까지), 미리보기, LQIP, 대표 색
        타일->>스토리지: 버전 붙은 키(artifacts/<id>/v<시각>/)로 저장, 이전 버전 삭제
        액션->>DB: 이미지 정보 저장
        액션->>웹: notifyWeb([slug])
        액션-->>업로더: "타일 N개를 만들었습니다"
    else 개발 환경
        액션-->>업로더: /api/artifacts/:id/image 로 직접 업로드
    end
```

## 4. 초안 미리보기와 편집 충돌 막기

관리 화면에서 비공개 유물을 공개 화면 모양으로 봅니다. 서명한 링크로만 들어가고, 미리 보는 동안에는 캐시를 건너뜁니다.

```mermaid
sequenceDiagram
    actor 큐레이터
    participant 관리 as 관리 화면<br/>/api/artifacts/:id/preview
    participant 시작 as web /api/preview
    participant 화면 as web 유물 화면<br/>(draftMode)
    participant 공개API as admin /api/public/artifacts/:slug

    큐레이터->>관리: "공개 사이트에서 미리 보기" (새 창)
    관리->>관리: 로그인 확인, 10분짜리 서명 (HMAC-SHA256, REVALIDATE_SECRET)
    관리-->>큐레이터: 307 → web /api/preview?slug&exp&sig
    큐레이터->>시작: 서명·만료 확인
    시작->>시작: draftMode().enable() (쿠키)
    시작-->>큐레이터: 307 → /artifacts/:slug
    큐레이터->>화면: 쿠키와 함께 요청 ('use cache'를 건너뜀)
    화면->>공개API: ?preview=1, Bearer 비밀값 (비공개도 받음)
    공개API-->>화면: 초안
    화면-->>큐레이터: 미리 보기 안내 + noindex
    큐레이터->>화면: "미리 보기 끝내기" (POST /api/preview/exit)
```

저장은 화면이 읽은 버전을 함께 보냅니다(낙관적 잠금). 유물 폼은 `content_version`, 주석 편집기는 `annotations_version`을 쓰고, 저장하면 1씩 올립니다. 다른 탭이나 다른 큐레이터가 먼저 저장했으면 `UPDATE … WHERE content_version = 읽은 버전`이 아무 줄도 바꾸지 못해, 덮어쓰지 않고 "먼저 저장했습니다"로 안내합니다. 버전이 없거나 잘못된 요청은 저장하지 않습니다. 주석 편집기는 저장에 성공했을 때만 서버가 돌려준 새 버전을 다음 저장의 기준으로 쓰고, 유물 폼은 고치기 시작한 때의 버전을 붙잡아 둡니다(그 뒤 공개 전환으로 화면을 다시 읽어도 새 버전을 보내지 않음).

## 5. 오프라인 대체: 전시실 사본과 관리 화면의 읽기 전용 데모 모드

바깥(관리 화면, 운영 DB)이 끊겨도 화면이 비지 않게 하는 두 갈래입니다. 전시실은 공개 API를 8초 기다리다 저장해 둔 사본으로 답하고, 관리 화면은 운영 DB를 3초 기다리다 시드를 넣은 메모리 DB로 엽니다.

```mermaid
sequenceDiagram
    actor 방문자
    participant 웹 as 공개 사이트<br/>getArtifacts ('use cache')
    participant 공개API as admin /api/public/artifacts
    participant 사본 as archive-snapshot.json<br/>(시드 300점, 한국어·영어)
    actor 게스트
    participant 관리 as 관리 화면<br/>getConsoleDb
    participant Neon as 운영 DB (Neon)
    participant 데모DB as 메모리 PGlite<br/>(시드 + 게스트 계정)

    방문자->>웹: /artifacts?q=검
    웹->>공개API: GET (Bearer 비밀값, 8초 제한)
    alt 8초 안에 답함
        공개API-->>웹: 목록
        웹->>웹: cacheLife("days") + 캐시 태그
    else 꺼짐·DB 끊김·시간 초과
        웹->>사본: 처음 쓸 때만 읽어 검증
        사본-->>웹: 같은 규칙으로 거르고 정렬한 목록
        웹->>웹: offline 표시, cacheLife("seconds")
        웹-->>방문자: 화면 + "저장해 둔 사본" 안내 (role="status")
    end
    Note over 웹: 몇 초 뒤 다음 요청에서 다시 시도해, 관리 화면이 돌아오면 원래 데이터로

    게스트->>관리: /login
    관리->>Neon: select 1 (3초 제한, 결과를 15초 기억)
    alt 닿음
        Neon-->>관리: live → 평소대로 운영 DB
    else 닿지 못함
        관리->>데모DB: 한 번만 열어 시드 넣기
        관리-->>게스트: 읽기 전용 데모 모드 안내, 큐레이터 로그인·저장·삭제 꺼짐
        Note over 관리: 공개 API는 데모 DB를 읽지 않고 실패 → 전시실이 사본으로 대신
    end
```

## 6. 딥줌 뷰어와 안내 투어

유물 화면은 OpenSeadragon(DOM을 직접 다루는 라이브러리)과 Redux 스토어를 `useEffectEvent`로 잇습니다. 뷰어는 이미지가 바뀔 때만 다시 만들고, 고른 주석(`activeId`)이 바뀌면 그 영역으로 확대합니다. 안내 투어의 시간 흐름은 사가가 맡습니다.

```mermaid
sequenceDiagram
    actor 방문자
    participant 화면 as 유물 화면<br/>(TourSync, 해설 패널)
    participant 스토어 as Redux 스토어<br/>(tour 슬라이스)
    participant 사가 as tourSaga
    participant 뷰어 as DeepZoomViewer<br/>(OpenSeadragon)
    participant 타일 as 타일 저장소<br/>(/tiles, 스토리지)

    화면->>스토어: loaded(주석 id들), 주소에 ?note=N이 있으면 selected
    뷰어->>뷰어: import("openseadragon") (이 화면에서만 받음)
    뷰어->>타일: image.dzi와 보이는 타일만
    alt 타일을 받음
        타일-->>뷰어: open → 주석 번호 버튼 얹기 (placeMarkers)
    else 설명 파일이나 타일을 받지 못함
        뷰어->>뷰어: 미리보기 → LQIP 순으로 한 장짜리 이미지로 다시 열기
        뷰어-->>방문자: "대체 이미지" 안내 (role="status"), 주석·확대는 그대로
    end
    방문자->>화면: 투어 재생
    화면->>스토어: played (첫 주석을 고름)
    스토어->>사가: takeLatest → tourLoop
    loop 주석마다
        스토어-->>뷰어: activeId 바뀜 → focusAnnotation이 그 영역으로 확대
        스토어-->>화면: 해설 패널이 주석 설명을 알림, 주소를 ?note=N으로 (replaceState)
        사가->>사가: race(8초 기다림, 멈춤·직접 선택)
        alt 8초가 먼저
            사가->>스토어: next (마지막이면 paused)
        else 방문자가 멈추거나 다른 주석을 고름
            사가->>스토어: paused (사용자 선택이 우선)
        end
    end
```

## 7. 정적 데모 빌드와 배포

2026-12-06부터 공개 운영은 서버 없는 정적 사이트입니다. `main`에 병합되면 GitHub Actions가 두 앱을 정적으로 내보내 Cloudflare Pages에 올립니다.

```mermaid
sequenceDiagram
    actor 개발자
    participant GH as GitHub (main)
    participant 배포 as deploy.yml
    participant 빌드 as build-static.mts<br/>(NEXT_PUBLIC_DEMO=1)
    participant Pages as Cloudflare Pages<br/>(web · admin · tiles)
    actor 방문자

    개발자->>GH: PR 병합 (필수 검사 check 통과)
    GH->>배포: push
    배포->>빌드: pnpm --filter @rizer/web deploy:static
    빌드->>빌드: *.demo.ts(x)를 먼저 고름, route.server.ts는 라우트에서 빠짐
    빌드->>빌드: 사본으로 모든 화면·사이트맵·피드·공유 이미지를 파일로, out/_headers에 보안 헤더
    빌드->>Pages: wrangler pages deploy out (rizer-web-ryushin01)
    배포->>빌드: pnpm --filter @rizer/admin deploy:static
    빌드->>빌드: 메모리 PGlite의 시드로 게스트 화면을 미리 그림
    빌드->>Pages: wrangler pages deploy out (rizer-admin-ryushin01)
    Note over Pages: 타일 사이트(rizer-tiles-ryushin01)는 시드 타일이 바뀔 때만 이 Mac에서 deploy:tiles
    방문자->>Pages: 전시실 /artifacts?q=검
    Pages-->>방문자: 미리 그린 HTML (기본 조건)
    방문자->>방문자: 브라우저가 사본을 그때 받아 검색 (search.demo.ts)
    방문자->>Pages: 관리 화면 /login → 게스트로 둘러보기
    Pages-->>방문자: 브라우저 안의 게스트 세션 (localStorage), 저장은 거절 안내
```
