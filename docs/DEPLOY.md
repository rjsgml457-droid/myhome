# 주말출발 배포 안내

Render 무료 요금제에 화면과 서버를 함께 올린다. DB는 Supabase를 그대로 쓴다. 요금과 조건은 2026-12-22에 확인했다.

## 1. 왜 Render인가

| | Render 무료 | Koyeb 무료 | Google Cloud Run |
|---|---|---|---|
| 카드 등록 | 공식 글은 필요 없다고 안내 | 필요 | 필요 |
| 서울 DB와 가까운 곳 | 싱가포르 | 프랑크푸르트, 워싱턴 | 서울 |
| 쉬는 시간 뒤 첫 접속 | 약 1분 | 확인 안 함 | 확인 안 함 |
| 설정 난이도 | 쉬움 | 쉬움 | 어려움 |

Render 무료 요금제의 한계는 다음과 같다.
- 15분 동안 접속이 없으면 쉬고, 다음 접속 때 다시 켜지는 데 약 1분 걸린다.
- 워크스페이스마다 한 달에 750시간까지 켤 수 있다. 서비스 하나는 계속 켜 두어도 넘지 않는다.
- Render는 무료 요금제를 정식 서비스용으로 권하지 않는다. 방문자가 늘면 유료로 바꾼다.

## 2. 올리는 방법

1. 이 저장소의 변경을 `main`에 합치고 push한다.
2. [Render](https://dashboard.render.com)에 GitHub 계정으로 가입한다.
3. **New → Blueprint**에서 `myhome` 저장소를 고른다. 저장소의 `render.yaml`을 읽어 설정이 채워진다.
4. 값을 묻는 칸 두 개에 `backend/.env`에 있는 값을 넣는다. 비밀번호는 작은따옴표를 빼고 넣는다.
   - `DATABASE_URL`
   - `DATABASE_PASSWORD`
5. 배포가 끝나면 Render가 알려 주는 `https://….onrender.com` 주소를 연다.

그 뒤로는 `main`에 push할 때마다 자동으로 다시 배포된다.

## 3. 올린 뒤 확인

- `/api/health`가 `"database":"postgresql"`을 보여 준다.
- 여행지 상세 주소에서 새로고침해도 화면이 나온다.
- **방문자 구분**: PC와 휴대폰(와이파이를 끄고)에서 같은 후기를 한 번씩 신고한다. 둘 다 신고가 되어야 한다. 휴대폰에서 "이미 신고한 글이에요"가 나오면 모든 방문자가 한 사람으로 보이는 것이므로 `CLIENT_IP_HEADER`를 다시 확인한다.

## 4. 알아 둘 것

- 배포한 사이트와 내 PC의 개발 서버가 **같은 DB**를 쓴다. 내 PC에서 쓴 후기도 실제 사이트에 보인다. 연습할 때는 `backend/.env`의 `DATABASE_URL`을 비워 내 PC의 SQLite 파일을 쓴다.
- 테이블 변경은 자동으로 적용되지 않는다. 마이그레이션이 생기면 push하기 전에 내 PC에서 `alembic upgrade head`를 실행한다.
- 여행지 갱신도 내 PC에서 `scripts.sync_tours`를 실행한다. 그래서 `TOUR_API_KEY`는 Render에 넣지 않는다.
- Supabase 무료 프로젝트는 7일 동안 활동이 적으면 멈출 수 있다. 멈추면 Supabase 대시보드에서 다시 켠다.
- `APP_ENV=production`이면 API 문서(`/docs`)를 열지 않고, DB 주소가 없으면 서버가 켜지지 않는다.

참고: [Render 무료 요금제](https://render.com/docs/free), [Render 지역](https://render.com/docs/regions), [render.yaml 형식](https://render.com/docs/blueprint-spec), [방문자 IP 헤더](https://render.com/articles/host-pocketbase-on-render), [Koyeb 요금](https://www.koyeb.com/docs/faqs/pricing), [Cloud Run 요금](https://docs.cloud.google.com/run/pricing)
