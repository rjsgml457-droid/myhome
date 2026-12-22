// 한국관광공사_국문 관광정보 서비스_GW (KorService2) 명세.
// 출처: https://www.data.go.kr/data/15101578/openapi.do 의 Swagger 명세 (2026-12-22 확인)
// 요청 변수 표기: "이름*|설명|미리보기 기본값" (*는 필수), 응답 필드 표기: "이름|설명"

export const PORTAL_URL = 'https://www.data.go.kr/data/15101578/openapi.do'
export const BASE_URL = 'https://apis.data.go.kr/B551011/KorService2'

const TYPE_LIST =
  '12 관광지, 14 문화시설, 15 축제공연행사, 25 여행코스, 28 레포츠, 32 숙박, 38 쇼핑, 39 음식점'

function lines(text) {
  return text
    .trim()
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => line.trim().split('|'))
}

function params(text) {
  return lines(text).map(([rawName, desc, value = '']) => ({
    name: rawName.replace('*', ''),
    required: rawName.endsWith('*'),
    desc,
    value,
  }))
}

function fields(text) {
  return lines(text).map(([name, desc]) => ({ name, desc }))
}

// 모든 기능에 공통으로 넣는 값. serviceKey는 개발 서버가 붙인다(vite.config.js).
export const COMMON_PARAMS = params(`
  serviceKey*|공공데이터포털에서 받은 인증키
  MobileOS*|OS 구분: IOS, AND(안드로이드), WEB, ETC|ETC
  MobileApp*|서비스 이름|myhome
  _type|json을 넣으면 JSON으로 응답(기본은 XML)|json
  numOfRows|한 페이지 결과 수|5
  pageNo|페이지 번호|1
`)

const REGION_AND_CLASS = `
  lDongRegnCd|법정동 시도 코드(ldongCode2로 조회)
  lDongSignguCd|법정동 시군구 코드(lDongRegnCd 필요)
  lclsSystm1|분류체계 대분류(lclsSystmCode2로 조회)
  lclsSystm2|분류체계 중분류(lclsSystm1 필요)
  lclsSystm3|분류체계 소분류(lclsSystm1, 2 필요)`

const ARRANGE =
  'arrange|정렬: A 제목순, C 수정일순, D 생성일순 / 대표 이미지가 있는 것만: O 제목순, Q 수정일순, R 생성일순'

const LEGACY = ['areaCode', 'sigunguCode', 'cat1', 'cat2', 'cat3']

const LIST_FIELDS = `
  contentid|콘텐츠 ID
  contenttypeid|콘텐츠 타입 ID
  title|제목
  addr1|주소
  addr2|상세주소
  zipcode|우편번호
  tel|전화번호
  firstimage|대표 이미지(원본)
  firstimage2|대표 이미지(썸네일)
  cpyrhtDivCd|이미지 저작권: Type1 출처표시, Type3 출처표시+변경금지
  mapx|경도(GPS X좌표)
  mapy|위도(GPS Y좌표)
  mlevel|지도 레벨
  createdtime|등록일
  modifiedtime|수정일
  lDongRegnCd|법정동 시도 코드
  lDongSignguCd|법정동 시군구 코드
  lclsSystm1|분류체계 대분류
  lclsSystm2|분류체계 중분류
  lclsSystm3|분류체계 소분류
  areacode|삭제 예정(lDongRegnCd로 대체)
  sigungucode|삭제 예정(lDongSignguCd로 대체)
  cat1|삭제 예정(lclsSystm1로 대체)
  cat2|삭제 예정(lclsSystm2로 대체)
  cat3|삭제 예정(lclsSystm3로 대체)`

const CODE_FIELDS = `
  code|코드
  name|코드 이름
  rnum|일련번호`

const IMAGE_FIELDS = `
  contentid|콘텐츠 ID
  originimgurl|원본 이미지
  smallimageurl|썸네일 이미지
  imgname|이미지 이름
  cpyrhtDivCd|이미지 저작권 유형
  serialnum|이미지 일련번호`

export const GROUPS = [
  { id: 'list', name: '목록 찾기' },
  { id: 'detail', name: '상세 정보' },
  { id: 'code', name: '코드 조회' },
  { id: 'barrier', name: '무장애 여행' },
]

export const ENDPOINTS = [
  {
    id: 'areaBasedList2',
    group: 'list',
    name: '지역기반 관광정보',
    use: '전체 목록이나 지역·분류별 목록을 가져와요. 둘러보기 첫 화면에 맞아요.',
    params: params(`
      ${ARRANGE}|O
      contentTypeId|관광 타입: ${TYPE_LIST}|12
      ${REGION_AND_CLASS}
      modifiedtime|수정일(YYYYMMDD)`),
    legacy: LEGACY,
    fields: fields(LIST_FIELDS),
  },
  {
    id: 'searchKeyword2',
    group: 'list',
    name: '키워드 검색',
    use: '이름으로 관광지를 찾아요. 검색창에 맞아요.',
    params: params(`
      keyword*|검색어(한글은 URL 인코딩 필요)|경복궁
      ${ARRANGE}|A
      ${REGION_AND_CLASS}`),
    legacy: LEGACY,
    fields: fields(LIST_FIELDS),
  },
  {
    id: 'locationBasedList2',
    group: 'list',
    name: '위치기반 관광정보',
    use: '좌표 주변의 관광지를 가져와요. "근처 볼거리"에 맞아요.',
    params: params(`
      mapX*|경도(WGS84)|126.9769
      mapY*|위도(WGS84)|37.5796
      radius*|반경(m), 최대 20000|1000
      arrange|정렬: A 제목순, C 수정일순, D 생성일순, E 거리순 / 대표 이미지가 있는 것만: O, Q, R, S(거리순)|E
      contentTypeId|관광 타입: ${TYPE_LIST}
      ${REGION_AND_CLASS}
      modifiedtime|수정일(YYYYMMDD)`),
    legacy: LEGACY,
    fields: fields(`${LIST_FIELDS}
      dist|중심 좌표에서의 거리`),
  },
  {
    id: 'searchFestival2',
    group: 'list',
    name: '행사정보',
    use: '시작일을 기준으로 축제·공연·행사를 가져와요.',
    params: params(`
      eventStartDate*|행사 시작일(YYYYMMDD)|TODAY
      eventEndDate|행사 종료일(YYYYMMDD)
      ${ARRANGE}|A
      ${REGION_AND_CLASS}
      modifiedtime|수정일(YYYYMMDD)`),
    legacy: LEGACY,
    fields: fields(`${LIST_FIELDS}
      eventstartdate|행사 시작일(YYYYMMDD)
      eventenddate|행사 종료일(YYYYMMDD)
      progresstype|축제 형태(취소, 행사연기)
      festivaltype|진행 형태(상시, 온라인, 격년제)`),
  },
  {
    id: 'searchStay2',
    group: 'list',
    name: '숙박정보',
    use: '숙박 시설 목록을 가져와요. 명세상 시도 코드가 필수예요.',
    params: params(`
      lDongRegnCd*|법정동 시도 코드(ldongCode2로 조회)|11
      lDongSignguCd|법정동 시군구 코드(lDongRegnCd 필요)
      ${ARRANGE}|A
      lclsSystm1|분류체계 대분류
      lclsSystm2|분류체계 중분류(lclsSystm1 필요)
      lclsSystm3|분류체계 소분류(lclsSystm1, 2 필요)
      modifiedtime|수정일(YYYYMMDD)`),
    legacy: LEGACY,
    fields: fields(LIST_FIELDS),
  },
  {
    id: 'areaBasedSyncList2',
    group: 'list',
    name: '동기화 목록',
    use: '데이터를 내 DB에 복사해 둘 때, 바뀌거나 숨겨진 항목을 확인해요.',
    params: params(`
      showflag|표출 여부: 1 표출, 0 비표출|1
      modifiedtime|수정일(YYYYMMDD)
      oldContentid|이전 콘텐츠 ID
      ${ARRANGE}|C
      contentTypeId|관광 타입: ${TYPE_LIST}
      ${REGION_AND_CLASS}`),
    legacy: LEGACY,
    fields: fields(`${LIST_FIELDS}
      showflag|표출 여부: 1 표출, 0 비표출
      oldContentid|이전 콘텐츠 ID`),
  },
  {
    id: 'detailCommon2',
    group: 'detail',
    name: '공통정보',
    use: '소개(overview)와 홈페이지를 포함한 기본 정보예요. 상세 화면에 꼭 필요해요.',
    params: params('contentId*|콘텐츠 ID(목록의 contentid)|126508'),
    fields: fields(`${LIST_FIELDS}
      overview|소개
      homepage|홈페이지 주소
      telname|전화번호 이름`),
  },
  {
    id: 'detailIntro2',
    group: 'detail',
    name: '소개정보',
    use: '이용시간, 쉬는 날, 주차처럼 관광 타입마다 다른 항목이에요.',
    params: params(`
      contentId*|콘텐츠 ID|126508
      contentTypeId*|관광 타입: ${TYPE_LIST}|12`),
    note: '관광 타입에 따라 내려오는 필드가 달라요. 같은 뜻도 이름이 달라서(쉬는 날: restdate, restdateculture, restdatefood) 타입별로 골라 써야 해요.',
    typedFields: [
      { type: '12 관광지', fields: fields(`
        usetime|이용시간
        restdate|쉬는 날
        useseason|이용 시기
        opendate|개장일
        parking|주차시설
        infocenter|문의 및 안내
        accomcount|수용 인원
        expguide|체험 안내
        expagerange|체험 가능 연령
        chkbabycarriage|유모차 대여
        chkcreditcard|신용카드 가능
        chkpet|반려동물 동반
        heritage1|세계문화유산 유무
        heritage2|세계자연유산 유무
        heritage3|세계기록유산 유무`) },
      { type: '14 문화시설', fields: fields(`
        usetimeculture|이용시간
        restdateculture|쉬는 날
        usefee|이용요금
        discountinfo|할인 정보
        spendtime|관람 소요시간
        parkingculture|주차시설
        parkingfee|주차요금
        infocenterculture|문의 및 안내
        accomcountculture|수용 인원
        scale|규모
        chkbabycarriageculture|유모차 대여
        chkcreditcardculture|신용카드 가능
        chkpetculture|반려동물 동반`) },
      { type: '15 축제공연행사', fields: fields(`
        eventstartdate|시작일
        eventenddate|종료일
        eventplace|장소
        placeinfo|행사장 위치 안내
        playtime|공연 시간
        usetimefestival|이용요금
        discountinfofestival|할인 정보
        spendtimefestival|관람 소요시간
        agelimit|관람 가능 연령
        bookingplace|예매처
        eventhomepage|행사 홈페이지
        program|행사 프로그램
        subevent|부대 행사
        festivalgrade|축제 등급
        sponsor1|주최자
        sponsor1tel|주최자 연락처
        sponsor2|주관사
        sponsor2tel|주관사 연락처`) },
      { type: '25 여행코스', fields: fields(`
        distance|총거리
        taketime|총 소요시간
        schedule|일정
        theme|테마
        infocentertourcourse|문의 및 안내`) },
      { type: '28 레포츠', fields: fields(`
        usetimeleports|이용시간
        restdateleports|쉬는 날
        openperiod|개장 기간
        usefeeleports|입장료
        reservation|예약 안내
        parkingleports|주차시설
        parkingfeeleports|주차요금
        infocenterleports|문의 및 안내
        accomcountleports|수용 인원
        scaleleports|규모
        expagerangeleports|체험 가능 연령
        chkbabycarriageleports|유모차 대여
        chkcreditcardleports|신용카드 가능
        chkpetleports|반려동물 동반`) },
      { type: '32 숙박', fields: fields(`
        checkintime|입실 시간
        checkouttime|퇴실 시간
        roomcount|객실 수
        roomtype|객실 유형
        reservationlodging|예약 안내
        reservationurl|예약 홈페이지
        refundregulation|환불 규정
        parkinglodging|주차시설
        infocenterlodging|문의 및 안내
        accomcountlodging|수용 가능 인원
        scalelodging|규모
        subfacility|부대시설(기타)
        foodplace|식음료장
        chkcooking|객실 내 취사
        pickup|픽업 서비스
        barbecue|바비큐장
        beauty|뷰티시설
        beverage|식음료장 여부
        bicycle|자전거 대여
        campfire|캠프파이어
        fitness|휘트니스센터
        karaoke|노래방
        publicbath|공용 샤워실
        publicpc|공용 PC실
        sauna|사우나실
        seminar|세미나실
        sports|스포츠시설`) },
      { type: '38 쇼핑', fields: fields(`
        opentime|영업시간
        restdateshopping|쉬는 날
        fairday|장 서는 날
        opendateshopping|개장일
        saleitem|판매 품목
        saleitemcost|품목별 가격
        shopguide|매장 안내
        culturecenter|문화센터 바로가기
        restroom|화장실 설명
        parkingshopping|주차시설
        infocentershopping|문의 및 안내
        scaleshopping|규모
        chkbabycarriageshopping|유모차 대여
        chkcreditcardshopping|신용카드 가능
        chkpetshopping|반려동물 동반`) },
      { type: '39 음식점', fields: fields(`
        firstmenu|대표 메뉴
        treatmenu|취급 메뉴
        opentimefood|영업시간
        restdatefood|쉬는 날
        opendatefood|개업일
        reservationfood|예약 안내
        packing|포장 가능
        discountinfofood|할인 정보
        parkingfood|주차시설
        infocenterfood|문의 및 안내
        seat|좌석 수
        scalefood|규모
        smoking|금연/흡연
        kidsfacility|어린이 놀이방
        chkcreditcardfood|신용카드 가능
        lcnsno|인허가번호`) },
    ],
    fields: fields(`
      contentid|콘텐츠 ID
      contenttypeid|콘텐츠 타입 ID`),
  },
  {
    id: 'detailInfo2',
    group: 'detail',
    name: '반복정보',
    use: '여러 건으로 반복되는 안내, 여행코스의 경유지, 숙소의 객실 정보예요.',
    params: params(`
      contentId*|콘텐츠 ID|126508
      contentTypeId*|관광 타입: ${TYPE_LIST}|12`),
    note: '명세의 contentTypeId 설명에는 25(여행코스)가 빠져 있지만, 응답에는 여행코스 필드가 있어요. 쓰기 전에 실제 호출로 확인하세요.',
    typedFields: [
      { type: '숙박·여행코스 외', fields: fields(`
        infoname|제목
        infotext|내용
        serialnum|반복 일련번호
        fldgubun|일련번호`) },
      { type: '25 여행코스', fields: fields(`
        subcontentid|하위 콘텐츠 ID
        subname|코스 이름
        subdetailoverview|코스 개요
        subdetailimg|코스 이미지
        subdetailalt|코스 이미지 설명
        subnum|반복 일련번호`) },
      { type: '32 숙박(객실)', fields: fields(`
        roomcode|객실 코드
        roomtitle|객실 이름
        roomsize1|크기(평)
        roomsize2|크기(㎡)
        roomcount|객실 수
        roombasecount|기준 인원
        roommaxcount|최대 인원
        roomoffseasonminfee1|비수기 주중 최소 요금
        roomoffseasonminfee2|비수기 주말 최소 요금
        roompeakseasonminfee1|성수기 주중 최소 요금
        roompeakseasonminfee2|성수기 주말 최소 요금
        roomintro|객실 소개
        roombathfacility|목욕시설
        roombath|욕조
        roomhometheater|홈시어터
        roomaircondition|에어컨
        roomtv|TV
        roompc|PC
        roomcable|케이블
        roominternet|인터넷
        roomrefrigerator|냉장고
        roomtoiletries|세면도구
        roomsofa|소파
        roomcook|취사용품
        roomtable|테이블
        roomhairdryer|드라이기
        roomimg1~5|객실 사진 1~5
        roomimg1alt~5alt|객실 사진 1~5 설명
        cpyrhtDivCd1~5|객실 사진 1~5 저작권 유형`) },
    ],
    fields: fields(`
      contentid|콘텐츠 ID
      contenttypeid|콘텐츠 타입 ID`),
  },
  {
    id: 'detailImage2',
    group: 'detail',
    name: '이미지정보',
    use: '대표 이미지 말고 다른 사진까지 여러 장 가져와요.',
    params: params(`
      contentId*|콘텐츠 ID|126508
      imageYN|Y 콘텐츠 이미지, N 음식점의 메뉴 이미지|Y`),
    fields: fields(IMAGE_FIELDS),
  },
  {
    id: 'detailPetTour2',
    group: 'detail',
    name: '반려동물 동반정보',
    use: '반려동물과 함께 갈 수 있는지 알려 줘요. contentId를 비우면 전체 목록이에요.',
    params: params('contentId|콘텐츠 ID'),
    fields: fields(`
      contentid|콘텐츠 ID
      acmpyTypeCd|동반 유형
      acmpyPsblCpam|동반 가능 동물
      acmpyNeedMtr|동반할 때 필요한 것
      etcAcmpyInfo|기타 동반 정보
      relaPosesFclty|구비 시설
      relaFrnshPrdlst|비치 품목
      relaRntlPrdlst|렌탈 품목
      relaPurcPrdlst|구매 품목
      relaAcdntRiskMtr|사고 대비 사항`),
  },
  {
    id: 'ldongCode2',
    group: 'code',
    name: '법정동 코드',
    use: '지역 필터에 쓸 시도·시군구 코드예요. 지금 권장되는 지역 코드예요.',
    params: params(`
      lDongRegnCd|비우면 시도 목록, 넣으면 그 시도의 시군구 목록
      lDongListYn|N 코드 조회, Y 전체 목록|N`),
    fields: fields(`${CODE_FIELDS}
      lDongRegnCd|시도 코드(lDongListYn이 Y일 때)
      lDongRegnNm|시도 이름(Y일 때)
      lDongSignguCd|시군구 코드(Y일 때)
      lDongSignguNm|시군구 이름(Y일 때)`),
  },
  {
    id: 'lclsSystmCode2',
    group: 'code',
    name: '분류체계 코드',
    use: '카테고리 필터에 쓸 대·중·소분류 코드예요. 지금 권장되는 분류 코드예요.',
    params: params(`
      lclsSystm1|대분류 코드
      lclsSystm2|중분류 코드(lclsSystm1 필요)
      lclsSystm3|소분류 코드(lclsSystm1, 2 필요)
      lclsSystmListYn|N 코드 조회, Y 전체 목록|N`),
    fields: fields(`${CODE_FIELDS}
      lclsSystm1Cd|대분류 코드(lclsSystmListYn이 Y일 때)
      lclsSystm1Nm|대분류 이름(Y일 때)
      lclsSystm2Cd|중분류 코드(Y일 때)
      lclsSystm2Nm|중분류 이름(Y일 때)
      lclsSystm3Cd|소분류 코드(Y일 때)
      lclsSystm3Nm|소분류 이름(Y일 때)`),
  },
  {
    id: 'areaCode2',
    group: 'code',
    name: '지역 코드(구)',
    use: '예전 지역 코드예요. 이 코드를 받는 areaCode 변수가 삭제 예정이라 ldongCode2를 쓰는 편이 좋아요.',
    params: params('areaCode|비우면 시도, 넣으면 시군구 목록'),
    fields: fields(CODE_FIELDS),
  },
  {
    id: 'categoryCode2',
    group: 'code',
    name: '서비스 분류 코드(구)',
    use: '예전 분류 코드예요. 이 코드를 받는 cat1~3 변수가 삭제 예정이라 lclsSystmCode2를 쓰는 편이 좋아요.',
    params: params(`
      contentTypeId|관광 타입: ${TYPE_LIST}
      cat1|대분류 코드
      cat2|중분류 코드
      cat3|소분류 코드`),
    fields: fields(CODE_FIELDS),
  },
  {
    id: 'barrierFreeList2',
    group: 'barrier',
    name: '무장애 목록',
    use: '무장애 여행 정보가 있는 관광지 목록이에요.',
    params: params(`
      isAccessibleTourism|열린관광지: 1 선정, 0 미선정|1
      arrange|정렬: A 제목순, C 수정일순, D 생성일순|A
      contentTypeId|관광 타입: ${TYPE_LIST}
      ${REGION_AND_CLASS}
      modifiedtime|수정일(YYYYMMDD)`),
    fields: fields(`
      contentid|콘텐츠 ID
      contenttypeid|관광 타입 ID
      title|제목
      addr1|주소
      addr2|상세주소
      zipcode|우편번호
      infocenter|문의 및 안내
      isAccessibleTourism|열린관광지: 1 선정, 0 미선정
      firstimage|대표 이미지(원본)
      firstimage2|대표 이미지(썸네일)
      cpyrhtDivCd|이미지 저작권: Type1, Type3, Type6(1유형+AI), Type8(3유형+AI)
      mapx|경도
      mapy|위도
      mlevel|지도 레벨
      createdtime|최초 등록일
      modifiedtime|수정일
      lDongRegnCd|법정동 시도 코드
      lDongSignguCd|법정동 시군구 코드
      lclsSystm1|분류체계 대분류
      lclsSystm2|분류체계 중분류
      lclsSystm3|분류체계 소분류`),
  },
  {
    id: 'barrierFreeDetail2',
    group: 'barrier',
    name: '무장애 상세',
    use: '장애인 주차, 접근로, 화장실, 수유실 같은 편의 정보예요. "유무" 필드는 1 있음, 0 없음이에요.',
    params: params('contentId*|콘텐츠 ID(barrierFreeList2의 contentid)|126508'),
    fields: fields(`
      contentid|콘텐츠 ID
      isAccessibleTourism|열린관광지: 1 선정, 0 미선정
      parking|장애인 주차구역 유무
      parkingLocation|주차 위치
      parkingCount|주차 개수
      publicTransport|대중교통 유무
      publicTransportRoute|대중교통 경로
      route|접근로 유무
      routeAccessRoute|접근 경로
      routeSlope|접근로 경사로 기울기
      wheelchair|휠체어 대여 유무
      wheelchairLocation|휠체어 대여 위치
      wheelchairType|휠체어 유형
      wheelchairCount|휠체어 대수
      exit|출입통로 유무
      exitType|출입구 유형
      exitThreshold|출입구 단차
      exitDoorWidth|출입문 유효폭
      exitSlope|출입구 경사로 기울기
      elevator|엘리베이터 유무
      restroom|장애인 화장실 유무
      restroomLocation|장애인 화장실 위치
      restroomActivitySpace|대변기 활동 공간
      restroomDoorWidth|화장실 출입문 유효폭
      restroomThreshold|화장실 단차
      restroomGrabBar|대변기 손잡이
      restroomSinkClearance|세면대 하단 여유
      restroomEmergencyBell|비상벨 위치
      auditorium|장애인 관람석 유무
      room|장애인 객실 유무
      roomTableClearance|테이블 하단 여유
      roomBedHeight|객실 침대 높이
      innerMovement|내부 이동 유무
      innerMovementPassageWidth|복도 유효폭
      innerMovementTurningRadius|휠체어 회전 반경
      handicapEtc|지체장애 기타 유무
      handicapEtcInfo|지체장애 기타 지원 정보
      audioGuide|오디오가이드 유무
      audioGuideType|오디오가이드 유형
      bigPrint|큰활자 홍보물 유무
      bigPrintReceiptLocation|큰활자 홍보물 수령 장소
      braillePromotion|점자 홍보물 유무
      braillePromotionReceiptLocation|점자 홍보물 수령 장소
      blindHandicapEtc|시각장애 기타 유무
      blindHandicapEtcInfo|시각장애 기타 지원 정보
      hearingHandicapEtc|청각장애 기타 유무
      hearingHandicapEtcInfo|청각장애 기타 지원 정보
      stroller|유모차 대여 유무
      strollerRentalLocation|유모차 대여 장소
      strollerCount|유모차 대수
      lactationRoom|수유실 유무
      babySpareChair|유아용 보조의자 유무
      infantsFamilyEtc|영유아가족 기타 유무
      infantsFamilyEtcInfo|영유아가족 기타 내용`),
  },
  {
    id: 'barrierFreeImage2',
    group: 'barrier',
    name: '무장애 이미지',
    use: '무장애 시설 사진이에요.',
    params: params('contentId*|콘텐츠 ID(barrierFreeList2의 contentid)|126508'),
    fields: fields(IMAGE_FIELDS),
  },
]

export const ERRORS = [
  { code: '20', name: 'SERVICE_KEY_IS_NULL', fix: '인증키 없이 호출했어요. .env.local의 TOUR_API_KEY를 확인하세요.' },
  { code: '30', name: 'SERVICE_KEY_IS_NOT_REGISTERED_ERROR', fix: '키가 틀렸거나 이 API의 활용신청이 안 됐어요.' },
  { code: '10', name: 'INVALID_REQUEST_PARAMETER_ERROR', fix: '요청 변수의 이름이나 값이 잘못됐어요.' },
  { code: '11', name: 'NO_MANDATORY_REQUEST_PARAMETERS_ERROR', fix: '필수 요청 변수가 빠졌어요.' },
  { code: '21', name: 'TEMPORARILY_DISABLE_THE_SERVICEKEY_ERROR', fix: '지금은 쓸 수 없는 키예요. 포털에서 키 상태를 확인하세요.' },
  { code: '33', name: 'UNSIGNED_CALL_ERROR', fix: '서명되지 않은 호출이에요.' },
]
