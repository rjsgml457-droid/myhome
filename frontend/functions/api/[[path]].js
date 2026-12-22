// /api로 시작하는 요청을 백엔드 Worker(myhome-api)에 넘긴다.
export const onRequest = ({ request, env }) => env.API.fetch(request)
