// ========================================== // 전체 스크립트를 감싸는 전역 설정 시작
// ========================================== // 디스플레이 정보 및 기능 처리를 위한 변수 선언
let alarms = JSON.parse(localStorage.getItem('alarms')) || []; // 로컬 스토리지에서 알람 리스트를 불러오거나 빈 배열로 초기화
let snoozeAlarms = []; // 활성화된 스누즈 알람들을 임시 저장하는 메모리 배열
let activeAlarm = null; // 현재 발생해서 화면에 울리고 있는 알람 객체 정보 저장
let audioCtx = null; // 오디오 합성을 위해 사용할 Web Audio API 컨텍스트 변수
let alarmIntervalId = null; // 알람음 재생 주기를 관리하기 위한 인터벌 ID
let audioOscillators = []; // 활성화된 모든 사운드 발진기(Oscillator) 노드 관리용 배열
let audioGainNode = null; // 볼륨 크기를 조절하기 위한 오디오 게인(Gain) 노드

// 타이머 관련 변수 정의
let timerDuration = 0; // 사용자가 설정한 타이머의 총 시간(초 단위)
let timerRemaining = 0; // 타이머가 완료될 때까지 남은 시간(초 단위)
let timerIsRunning = false; // 타이머가 현재 카운트다운 중인지 여부 플래그
let timerIntervalId = null; // 타이머 1초 주기를 관리하기 위한 인터벌 ID

// 스톱워치 관련 변수 정의
let swIsRunning = false; // 스톱워치가 현재 째깍이며 흐르는 중인지 표시하는 플래그
let swStartTime = 0; // 스톱워치를 시작하거나 재개한 원점의 시스템 타임스탬프
let swElapsedTime = 0; // 누적된 이전 실행 시간 기록 (일시정지 후 재개 시 사용)
let swRafId = null; // 초당 60회 갱신을 구동하기 위한 requestAnimationFrame ID
let swLastLapTime = 0; // 마지막 랩타임 기록이 생성된 누적 시점 기록
let swLapCount = 0; // 생성된 랩타임 행들의 카운터 변수

// DOM 엘리먼트 수집 영역
const mainClockTime = document.getElementById('main-clock-time'); // 대시보드 대형 시계의 시간 영역 엘리먼트
const mainClockDate = document.getElementById('main-clock-date'); // 대시보드 시계 아래 날짜 영역 엘리먼트
const navItems = document.querySelectorAll('.nav-item'); // 좌측 사이드바 탭 전환 단추들의 리스트
const tabContents = document.querySelectorAll('.tab-content'); // 탭 클릭 시 스위칭될 화면 컨텐츠 목록
const addAlarmBtn = document.getElementById('add-alarm-btn'); // 알람 추가 화면 열기 액션 버튼
const alarmModal = document.getElementById('alarm-modal'); // 알람 편집 다이얼로그 모달 래퍼
const modalClose = document.getElementById('modal-close'); // 알람 편집 모달 우측 상단 닫기 X 버튼
const modalTitle = document.getElementById('modal-title'); // 알람 모달의 헤더 제목 표시줄
const alarmHourInput = document.getElementById('alarm-hour-input'); // 알람 시간 지정용 인풋 박스
const alarmMinuteInput = document.getElementById('alarm-minute-input'); // 알람 분 지정용 인풋 박스
const alarmNameInput = document.getElementById('alarm-name-input'); // 알람 개별 명칭 입력 창
const dayBtns = document.querySelectorAll('.day-btn'); // 모달 내부 일~토요일 선택용 서클 버튼들
const alarmSnoozeSelect = document.getElementById('alarm-snooze-select'); // 스누즈 텀(시간) 드롭다운 필드
const alarmSoundSelect = document.getElementById('alarm-sound-select'); // 알람 소리 선택 드롭다운 필드
const alarmModalCancel = document.getElementById('alarm-modal-cancel'); // 모달 하단 취소 단추
const alarmModalSave = document.getElementById('alarm-modal-save'); // 모달 하단 저장 및 반영 단추
const alarmsListContainer = document.getElementById('alarms-list-container'); // 생성된 알람 카드가 그려질 리스트 컨테이너
const alarmTriggerScreen = document.getElementById('alarm-trigger-screen'); // 알람 발동 전체화면 가림막 팝업
const triggerAlarmTime = document.getElementById('trigger-alarm-time'); // 알람 팝업 중심에 크게 뜰 지정 시각 텍스트
const triggerAlarmName = document.getElementById('trigger-alarm-name'); // 팝업창 내 울리고 있는 알람 이름
const triggerDismissBtn = document.getElementById('trigger-dismiss-btn'); // 알람 강제 종료 및 정지 단추
const triggerSnoozeBtn = document.getElementById('trigger-snooze-btn'); // 알람 스누즈 설정 단추

// 타이머 DOM 엘리먼트 수집
const timerHour = document.getElementById('timer-hour'); // 타이머 시 설정 창
const timerMin = document.getElementById('timer-min'); // 타이머 분 설정 창
const timerSec = document.getElementById('timer-sec'); // 타이머 초 설정 창
const timerInputs = document.getElementById('timer-inputs'); // 타이머 입력부 그룹 감싸개
const timerNumericDisplay = document.getElementById('timer-numeric-display'); // 작동 중 글씨 표기부
const timerProgressBar = document.getElementById('timer-progress-bar'); // 프로그레스 바 변동 원
const timerStartBtn = document.getElementById('timer-start-btn'); // 타이머 기동 단추
const timerPauseBtn = document.getElementById('timer-pause-btn'); // 타이머 정지 단추
const timerResetBtn = document.getElementById('timer-reset-btn'); // 타이머 재시작 초기화 단추

// 스톱워치 DOM 엘리먼트 수집
const swTimeDisplay = document.getElementById('sw-time-display'); // 스톱워치 큰 숫자 표시 필드
const swStartBtn = document.getElementById('sw-start-btn'); // 스톱워치 시작 단추
const swPauseBtn = document.getElementById('sw-pause-btn'); // 스톱워치 멈춤 단추
const swLapBtn = document.getElementById('sw-lap-btn'); // 스톱워치 구간 랩타임 버튼
const swResetBtn = document.getElementById('sw-reset-btn'); // 스톱워치 수치 리셋 버튼
const lapsListBody = document.getElementById('laps-list-body'); // 랩타임 표 내용부 바디

// 요일 선택을 보관할 임시 배열 (알람 신규 작성/편집 시 활용)
let selectedWeekdays = []; // 선택된 0-6 요일 번호들이 담길 배열

// 윈도우 11 알람 시계 부팅 및 상태 동기화 처리
function initApp() { // 초기 구동 로직 함수 선언
  updateClock(); // 현재 시각 및 날짜 렌더링 함수 최초 호출
  setInterval(updateClock, 1000); // 1초 단위로 배너 시계 동기화 설정
  renderAlarms(); // 로컬 저장소 알람들을 카드 리스트 형태로 화면에 출력
  setupEventListeners(); // 모든 버튼 클릭 이벤트 및 상호작용 등록 함수 호출
} // 초기 구동 함수 마침

// 배너 실시간 시계 동기화 처리 함수
function updateClock() { // 시계 갱신 함수
  const now = new Date(); // 새로운 데이트 인스턴스 생성
  const hours = String(now.getHours()).padStart(2, '0'); // 시 단위를 2자리 문자로 포맷팅
  const minutes = String(now.getMinutes()).padStart(2, '0'); // 분 단위를 2자리 문자로 포맷팅
  const seconds = String(now.getSeconds()).padStart(2, '0'); // 초 단위를 2자리 문자로 포맷팅
  
  mainClockTime.textContent = `${hours}:${minutes}:${seconds}`; // 시계 요소 텍스트 덮어쓰기
  
  const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }; // 날짜 한글 출력 옵션 설정
  mainClockDate.textContent = now.toLocaleDateString('ko-KR', options); // 날짜 레이블 텍스트 덮어쓰기
  
  checkAlarms(now); // 매초 째깍이며 알람 작동 여부를 내부 감시
} // 시계 갱신 함수 마침

// 네비게이션 탭 전환 처리 기능
navItems.forEach(item => { // 모든 메뉴 아이템 루프
  item.addEventListener('click', () => { // 클릭 리스너 연결
    navItems.forEach(btn => btn.classList.remove('active')); // 기존 활성 버튼의 active 클래스 제거
    item.classList.add('active'); // 클릭된 버튼에 active 클래스 추가
    
    const targetTab = item.getAttribute('data-tab'); // 대상 콘텐츠 아이디 읽기
    tabContents.forEach(content => { // 모든 콘텐츠 영역 루프
      if (content.id === `${targetTab}-content`) { // 매칭되는 아이디일 때
        content.classList.add('active'); // 화면 노출
      } else { // 다를 때
        content.classList.remove('active'); // 화면 비노출
      } // 조건문 분기 종료
    }); // 콘텐츠 루프 종료
  }); // 클릭 리스너 종료
}); // 네비게이션 설정 종료

// 알람 카드 렌더링 루틴
function renderAlarms() { // 알람 리스트 출력 함수
  alarmsListContainer.innerHTML = ''; // 기존에 생성되어있던 리스트 돔 비우기
  
  if (alarms.length === 0) { // 생성된 알람이 존재하지 않을 때
    alarmsListContainer.innerHTML = `<div class="alarm-card-empty" style="text-align: center; color: var(--text-muted); padding: 40px; font-size: 14px;">설정된 알람이 없습니다.</div>`; // 빈 메시지 카드 표기
    return; // 함수 조기 종료
  } // 조건문 종료
  
  alarms.forEach(alarm => { // 모든 알람 요소를 순회
    const card = document.createElement('div'); // 카드 부모 박스 동적 생성
    card.className = `alarm-card ${alarm.active ? '' : 'disabled'}`; // 활성 여부에 따른 CSS 클래스 바인딩
    card.dataset.id = alarm.id; // 삭제나 편집 시 식별할 고유 id 지정
    
    const formattedHour = alarm.hour % 12 === 0 ? 12 : alarm.hour % 12; // 24시간제를 12시간제로 변환 계산
    const ampm = alarm.hour >= 12 ? '오후' : '오전'; // 오전/오후 조건 판별
    const strHour = String(formattedHour).padStart(2, '0'); // 시 단위를 2자리로 가공
    const strMin = String(alarm.minute).padStart(2, '0'); // 분 단위를 2자리로 가공
    
    const weekdaysText = getWeekdaysText(alarm.weekdays); // 요일 배열을 한글 정보로 변형
    const snoozeText = alarm.snoozeMinutes > 0 ? `스누즈: ${alarm.snoozeMinutes}분` : '스누즈 없음'; // 스누즈 텍스트화
    const soundLabel = getSoundLabel(alarm.soundType); // 기계적인 오디오 타입을 친숙한 명칭으로 포맷
    
    card.innerHTML = `
      <div class="alarm-info">
        <div class="alarm-time-row">
          <span class="alarm-card-ampm">${ampm}</span>
          <span class="alarm-card-time">${strHour}:${strMin}</span>
        </div>
        <div class="alarm-details-row">
          <span>${alarm.name}</span>
          <span class="alarm-days-summary">${weekdaysText}</span>
          <span>${soundLabel}</span>
          <span>${snoozeText}</span>
        </div>
      </div>
      <div class="alarm-controls">
        <label class="switch">
          <input type="checkbox" class="alarm-toggle-checkbox" ${alarm.active ? 'checked' : ''}>
          <span class="slider"></span>
        </label>
        <button class="delete-alarm-btn" aria-label="알람 삭제">
          <svg viewBox="0 0 24 24" width="16" height="16">
            <polyline points="3 6 5 6 21 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    `; // 카드 내부 컨텐츠 템플릿 스트링 삽입 완료
    
    // 알람 카드 더블 클릭 시 편집 모드로 연결
    card.addEventListener('dblclick', (e) => { // 더블 클릭 이벤트 핸들러
      if (e.target.closest('.alarm-controls')) return; // 체크박스나 휴지통 누른 더블클릭은 연동 차단
      openAlarmModal(alarm); // 모달을 해당 알람 객체 정보로 사전 세팅해서 열기
    }); // 더블 클릭 리스너 종료
    
    // 활성 상태 제어용 스위치 클릭 처리
    const toggleCheckbox = card.querySelector('.alarm-toggle-checkbox'); // 체크박스 선택
    toggleCheckbox.addEventListener('change', () => { // 변동 이벤트
      alarm.active = toggleCheckbox.checked; // 체크박스 부울 값을 알람 상태에 복사
      saveAlarmsToStorage(); // 스토리지에 데이터 영속 저장
      card.className = `alarm-card ${alarm.active ? '' : 'disabled'}`; // 실시간 카드 투명도 토글 적용
    }); // 이벤트 종료
    
    // 휴지통 삭제 버튼 처리
    const deleteBtn = card.querySelector('.delete-alarm-btn'); // 삭제 단추 선택
    deleteBtn.addEventListener('click', () => { // 클릭 리스너
      deleteAlarm(alarm.id); // 알람 삭제 비즈니스 로직 실행
    }); // 리스너 종료
    
    alarmsListContainer.appendChild(card); // 컨테이너 돔에 해당 완성된 카드 노드 추가
  }); // 루프 종료
} // 알람 출력 함수 마침

// 요일 배열을 한글 축약형 요일 텍스트 정보로 변환
function getWeekdaysText(weekdays) { // 변환 함수 선언
  if (weekdays.length === 0) return '매일'; // 하나도 안 정해졌다면 매일 알림 처리
  if (weekdays.length === 7) return '매일'; // 전체 선택 시에도 매일
  if (weekdays.length === 5 && !weekdays.includes(0) && !weekdays.includes(6)) return '주중'; // 0,6(주말)이 없고 월~금 5개면 평일 주중
  if (weekdays.length === 2 && weekdays.includes(0) && weekdays.includes(6)) return '주말'; // 일, 토만 포함 시 주말
  
  const daysKor = ['일', '월', '화', '수', '목', '금', '토']; // 요일 명칭 매칭 배열
  const temp = [...weekdays].sort((a, b) => a - b); // 정렬하여 보기 좋게 셋업
  return temp.map(d => daysKor[d]).join(', '); // 요일 문자들을 콤마로 연결
} // 요일 텍스트화 종료

// 사운드 타입의 사용자 라벨 명칭 변형
function getSoundLabel(soundType) { // 사운드 한글 라벨 맵핑 함수
  switch (soundType) { // 조건 분기
    case 'chime': return '차임벨'; // 맑은벨 매칭
    case 'beeps': return '클래식 경고음'; // 비프음 매칭
    case 'electronic': return '일렉트로닉 사이렌'; // 사이렌 매칭
    case 'melodic': return '어쿠스틱 멜로디'; // 멜로디 매칭
    default: return '차임벨'; // 디폴트 벨
  } // 분기 마침
} // 맵핑 함수 마침

// 로컬 스토리지에 알람 목록 쓰기
function saveAlarmsToStorage() { // 영속화 함수
  localStorage.setItem('alarms', JSON.stringify(alarms)); // 알람 전역 배열을 직렬화하여 저장
} // 영속화 함수 마침

// 특정 알람 삭제 기능
function deleteAlarm(id) { // 알람 삭제 로직
  alarms = alarms.filter(a => a.id !== id); // 해당 id가 아닌 알람들만 남긴 새 배열 반환
  saveAlarmsToStorage(); // 바뀐 배열 영속 저장
  renderAlarms(); // 화면 카드 목록 리빌딩
} // 삭제 로직 마침

// 알람 추가/편집 모달창 조작 기작
let editingAlarmId = null; // 현재 편집 상태인 알람의 id (신규 작성 시 null 유지)

function openAlarmModal(alarm = null) { // 모달 창 오픈 함수
  if (alarm) { // 알람 객체가 파라미터로 넘어왔다면 (편집 상태)
    editingAlarmId = alarm.id; // 편집 대상 ID 백업
    modalTitle.textContent = '알람 편집'; // 윈도우 타이틀 수정
    alarmHourInput.value = String(alarm.hour).padStart(2, '0'); // 시간 세팅
    alarmMinuteInput.value = String(alarm.minute).padStart(2, '0'); // 분 세팅
    alarmNameInput.value = alarm.name; // 명칭 세팅
    selectedWeekdays = [...alarm.weekdays]; // 반복 요일 복사
    alarmSnoozeSelect.value = String(alarm.snoozeMinutes); // 스누즈 세팅
    alarmSoundSelect.value = alarm.soundType; // 사운드 종류 세팅
  } else { // 신규 추가 상태인 경우
    editingAlarmId = null; // ID 초기화
    modalTitle.textContent = '알람 추가'; // 타이틀 세팅
    const now = new Date(); // 현재 시간 인스턴스 생성
    alarmHourInput.value = String(now.getHours()).padStart(2, '0'); // 지금 시 단위를 기본값 지정
    alarmMinuteInput.value = String(now.getMinutes()).padStart(2, '0'); // 지금 분 단위를 기본값 지정
    alarmNameInput.value = '알람'; // 디폴트 텍스트 지정
    selectedWeekdays = []; // 빈 선택 요일 배열
    alarmSnoozeSelect.value = '10'; // 10분 기본 스누즈
    alarmSoundSelect.value = 'chime'; // 디폴트 사운드 지정
  } // 분기 종료
  
  syncWeekdayBtns(); // 요일 버튼들의 활성화(파란색) 클래스를 현재 배열 데이터 기반으로 정합화
  alarmModal.classList.add('open'); // 모달을 화면에 렌더링 활성화
} // 오픈 함수 마침

function closeAlarmModal() { // 닫기 함수
  alarmModal.classList.remove('open'); // 클래스 제거하여 모달 숨김
  editingAlarmId = null; // 타겟 ID 초기화
} // 닫기 함수 마침

function syncWeekdayBtns() { // 요일 선택 버튼 UI 상태 동기화 함수
  dayBtns.forEach(btn => { // 모든 단추 순회
    const day = parseInt(btn.dataset.day); // 각 버튼 고유 요일 넘버 파싱
    if (selectedWeekdays.includes(day)) { // 선택 배열에 있다면
      btn.classList.add('active'); // 강조 색 클래스 적용
    } else { // 없다면
      btn.classList.remove('active'); // 클래스 해제
    } // 조건 분기 종료
  }); // 루프 종료
} // 동기화 함수 마침

// 요일 버튼 클릭 시 동작 처리
dayBtns.forEach(btn => { // 각 요일 원형 단추 등록
  btn.addEventListener('click', () => { // 클릭 리스너 연결
    const day = parseInt(btn.dataset.day); // 요일 번호 정수화
    if (selectedWeekdays.includes(day)) { // 기존에 이미 포함되어 있는 요일이라면
      selectedWeekdays = selectedWeekdays.filter(d => d !== day); // 배열에서 뺀다
    } else { // 새로 선택했다면
      selectedWeekdays.push(day); // 배열에 신규 추가
    } // 분기 종료
    syncWeekdayBtns(); // 버튼 UI 실시간 업데이트
  }); // 리스너 종료
}); // 요일버튼 처리 종료

// 모달 저장 처리
alarmModalSave.addEventListener('click', () => { // 저장 이벤트 핸들러
  let h = parseInt(alarmHourInput.value) || 0; // 시 입력값 가져오기
  let m = parseInt(alarmMinuteInput.value) || 0; // 분 입력값 가져오기
  
  // 비정상 시간 값 범위 검증 및 보정 보장
  if (h < 0) h = 0; // 시 0 밑은 0
  if (h > 23) h = 23; // 시 23 위는 23
  if (m < 0) m = 0; // 분 0 밑은 0
  if (m > 59) m = 59; // 분 59 위는 59
  
  const name = alarmNameInput.value.trim() || '알람'; // 공백 제거 및 디폴트 알람 명명
  const snoozeMinutes = parseInt(alarmSnoozeSelect.value); // 스누즈 값 정수 변환
  const soundType = alarmSoundSelect.value; // 선택한 사운드 타입 복제
  
  if (editingAlarmId !== null) { // 편집 저장 상태일 때
    const targetIdx = alarms.findIndex(a => a.id === editingAlarmId); // 타겟 요소를 배열에서 찾아 인덱싱
    if (targetIdx !== -1) { // 정상 검출 시
      alarms[targetIdx] = { // 객체 완전히 수정 업데이트
        id: editingAlarmId, // 기존 id 유지
        hour: h, // 수정 시
        minute: m, // 수정 분
        name: name, // 수정 명칭
        active: true, // 수정하면 무조건 active를 true로 켜서 활성화
        weekdays: [...selectedWeekdays], // 수정된 요일 세팅
        snoozeMinutes: snoozeMinutes, // 수정 스누즈
        soundType: soundType // 수정 음향
      }; // 덮어쓰기 완료
    } // 내부 조건 종료
  } else { // 신규 저장 상태일 때
    const newAlarm = { // 뉴 알람 생성
      id: Date.now(), // 고유 ID로 타임스탬프 밀리초 사용
      hour: h, // 설정 시
      minute: m, // 설정 분
      name: name, // 명칭
      active: true, // 신규 생성 시 기본 켬
      weekdays: [...selectedWeekdays], // 반복 요일
      snoozeMinutes: snoozeMinutes, // 스누즈 간격
      soundType: soundType // 사운드 종류
    }; // 새 인스턴스 완성
    alarms.push(newAlarm); // 전역 배열 리스트 끝에 붙이기
  } // 전체 조건 종료
  
  saveAlarmsToStorage(); // 영속 보존
  renderAlarms(); // 카드리스트 재구성
  closeAlarmModal(); // 창 닫기
}); // 저장 종료

// 알람 감시 및 실시간 트리거 체크
function checkAlarms(now) { // 알람 발생 상태 탐지 함수
  const currentHour = now.getHours(); // 현재 시각 시 추출
  const currentMinute = now.getMinutes(); // 현재 시각 분 추출
  const currentSecond = now.getSeconds(); // 현재 시각 초 추출
  const currentDay = now.getDay(); // 현재 요일 (0-6) 추출
  
  if (currentSecond !== 0) return; // 1초 간격 검사 시 매분 시작(00초) 시점에 딱 한번만 작동하도록 방어
  
  // 일반 알람 리스트 체크
  alarms.forEach(alarm => { // 모든 일반 설정 알람 루프
    if (!alarm.active) return; // 꺼진 알람은 무시
    const isToday = alarm.weekdays.length === 0 || alarm.weekdays.includes(currentDay); // 당일 작동 대상(평일/주말/매일) 여부 검사
    if (alarm.hour === currentHour && alarm.minute === currentMinute && isToday) { // 정확한 시, 분 도달 및 작동 요일 일치 시
      triggerAlarm(alarm); // 알람 팝업 및 오디오 발동
    } // 분기 마침
  }); // 루프 종료
  
  // 일시적 스누즈 알람 목록도 함께 체크
  snoozeAlarms.forEach((snooze, index) => { // 현재 예약 대기 중인 모든 스누즈 루프
    if (snooze.hour === currentHour && snooze.minute === currentMinute) { // 스누즈 설정 시각 도달 시
      triggerAlarm(snooze); // 알람 팝업 및 오디오 발동
      snoozeAlarms.splice(index, 1); // 울렸으므로 대기 큐 배열에서 해당 스누즈 항목 폐기
    } // 조건 종료
  }); // 스누즈 루프 종료
} // 체크 함수 종료

// 알람 울림 팝업 전개 및 사운드 가동
function triggerAlarm(alarm) { // 알람 발생 연출 실행 함수
  activeAlarm = alarm; // 현재 울리는 알람으로 변수 전역 고정
  
  const ampm = alarm.hour >= 12 ? '오후' : '오전'; // 오전 오후 판별
  const formattedHour = alarm.hour % 12 === 0 ? 12 : alarm.hour % 12; // 12시간제 변환
  const strHour = String(formattedHour).padStart(2, '0'); // 포맷팅
  const strMin = String(alarm.minute).padStart(2, '0'); // 포맷팅
  
  triggerAlarmTime.textContent = `${ampm} ${strHour}:${strMin}`; // 팝업 대형 시각 덮어쓰기
  triggerAlarmName.textContent = alarm.name; // 팝업창 알람명 덮어쓰기
  
  alarmTriggerScreen.classList.add('active'); // 전체화면 팝업창을 화면에 노출
  
  playAlarmSynth(alarm.soundType); // Web Audio API를 활용한 소리 무한 루프 활성화
} // 알람 발생 함수 마침

// Web Audio API 기반 오디오 신디사이저 엔진
function playAlarmSynth(soundType) { // 오디오 신디 합성 함수
  if (!audioCtx) { // 오디오 컨텍스트가 널(Null)인 최초 시점
    audioCtx = new (window.AudioContext || window.webkitAudioContext)(); // 브라우저 호환성을 갖추어 인스턴스 새로 생성
  } // 초기화 분기 마침
  
  if (audioCtx.state === 'suspended') { // 브라우저 보안 규정(AutoPlay 차단 정책)으로 일시 중단된 경우
    audioCtx.resume(); // 컨텍스트 가동 복구 명령 실행
  } // 분기 마침
  
  // 기존 작동 중이던 찌꺼기 사운드 자원 해제
  stopAlarmSynth(); // 중복 방지를 위해 클리어 루틴 호출

  audioGainNode = audioCtx.createGain(); // 마스터 볼륨 게인 제어 노드 연결
  audioGainNode.gain.setValueAtTime(0.3, audioCtx.currentTime); // 볼륨 강도를 적정 수준인 0.3으로 셋업
  audioGainNode.connect(audioCtx.destination); // 최종 스피커 장치로 경로 연결

  let tickCount = 0; // 주기적 재생 변화를 기록할 카운터

  // 사운드 패턴별 생성 인터벌 실행
  alarmIntervalId = setInterval(() => { // 반복 타이머
    const now = audioCtx.currentTime; // 정확한 가상 오디오 현재 타임스탬프 읽기
    
    if (soundType === 'chime') { // 1. 맑고 청아한 디지털 차임벨
      // 도(C), 미(E), 솔(G), 도(C) 코드 아르페지오 멜로디
      const notes = [523.25, 659.25, 783.99, 1046.50]; // 헤르츠 음역 배열
      const freq = notes[tickCount % notes.length]; // 순차 음역 로테이션 선정
      
      const osc = audioCtx.createOscillator(); // 발진기 노드 제작
      const gain = audioCtx.createGain(); // 노드 볼륨 제어용 게인 제작
      
      osc.type = 'sine'; // 청량감을 위해 사인파 형태 지정
      osc.frequency.setValueAtTime(freq, now); // 설정 주파수 전달
      
      gain.gain.setValueAtTime(0.4, now); // 0.4 크기로 볼륨 시작
      gain.gain.exponentialRampToValueAtTime(0.001, now + 1.8); // 1.8초 동안 종소리 울림이 부드럽게 감쇠하여 여운 구현
      
      osc.connect(gain); // 발진기를 볼륨 게인 노드와 연결
      gain.connect(audioGainNode); // 볼륨 노드를 마스터 게인 노드로 연결
      
      osc.start(now); // 지금부터 물리 소리 발진 개시
      osc.stop(now + 1.8); // 1.8초 후 오프 소거 설정
      
      audioOscillators.push(osc); // 향후 강제 취소 관리를 위해 오실레이터 전역 보관
      
    } else if (soundType === 'beeps') { // 2. 옛날 전자시계 비프 알람음
      // 피피픽 피피픽 연속 비프음 패턴
      for (let i = 0; i < 3; i++) { // 세 번 연달아 삑 소리 셋팅을 위한 포문
        const start = now + (i * 0.15); // 비프 간격을 150밀리초 간격으로 스케줄링
        const stop = start + 0.08; // 80밀리초 동안 소리 울림 유지
        
        const osc = audioCtx.createOscillator(); // 발진기 생성
        const gain = audioCtx.createGain(); // 볼륨 생성
        
        osc.type = 'square'; // 딱딱 끊어지는 특유의 전자음 느낌을 위한 사각파
        osc.frequency.setValueAtTime(880, start); // 880Hz 고주파 하이피치 설정
        
        gain.gain.setValueAtTime(0.3, start); // 시작
        gain.gain.setValueAtTime(0.001, stop); // 종료 시점 무음화
        
        osc.connect(gain); // 결합
        gain.connect(audioGainNode); // 마스터 연계
        
        osc.start(start); // 지정 시각 재생 작동
        osc.stop(stop + 0.01); // 지정 시각 차단
        
        audioOscillators.push(osc); // 보관
      } // 루프 종료
      
    } else if (soundType === 'electronic') { // 3. 요란한 일렉트로닉 사이렌
      // 삐-뽀- 삐-뽀 사이렌 효과음
      const osc = audioCtx.createOscillator(); // 발진기 생성
      const gain = audioCtx.createGain(); // 볼륨 제어 생성
      
      osc.type = 'sawtooth'; // 다소 날카롭고 시끄러운 톱니파 사용
      const baseFreq = tickCount % 2 === 0 ? 600 : 900; // 주기적으로 고음 저음 왕복
      
      osc.frequency.setValueAtTime(baseFreq, now); // 베이스 진동수 지정
      osc.frequency.linearRampToValueAtTime(tickCount % 2 === 0 ? 900 : 600, now + 0.45); // 진동이 부드럽게 오르락내리락 사이렌 소리 합성
      
      gain.gain.setValueAtTime(0.25, now); // 볼륨 지정
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48); // 끝 깎기
      
      osc.connect(gain); // 결합
      gain.connect(audioGainNode); // 마스터 연계
      
      osc.start(now); // 시작
      osc.stop(now + 0.5); // 정지
      
      audioOscillators.push(osc); // 보관
      
    } else if (soundType === 'melodic') { // 4. 아늑한 멜로디 연주 패턴
      // 잔잔한 아르페지오 코드 진행 플레이
      const progress = [
        [261.63, 329.63, 392.00, 523.25], // C코드 (도, 미, 솔, 도)
        [293.66, 349.23, 440.00, 587.33], // Dm코드 (레, 파, 라, 레)
        [329.63, 392.00, 493.88, 659.25], // Em코드 (미, 솔, 시, 미)
        [349.23, 440.00, 523.25, 698.46]  // F코드 (파, 라, 도, 파)
      ]; // 코드 진행 구성 정의
      const chordIdx = Math.floor(tickCount / 4) % progress.length; // 4회 재생 단위로 화성(코드) 교체 계산
      const noteIdx = tickCount % 4; // 개별 노트 피치 인덱싱
      const freq = progress[chordIdx][noteIdx]; // 주파수 추출
      
      const osc = audioCtx.createOscillator(); // 발진 생성
      const gain = audioCtx.createGain(); // 노드 생성
      
      osc.type = 'triangle'; // 자극적이지 않고 부드러운 삼각파 파형 지정
      osc.frequency.setValueAtTime(freq, now); // 진동수 지정
      
      gain.gain.setValueAtTime(0.3, now); // 시작 음량
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.9); // 자연스러운 쇠퇴 효과 연출
      
      osc.connect(gain); // 결합
      gain.connect(audioGainNode); // 마스터 연결
      
      osc.start(now); // 재생
      osc.stop(now + 1.0); // 정지
      
      audioOscillators.push(osc); // 보관
    } // 패턴 체크 분기 전체 종료
    
    tickCount++; // 다음 주기를 위해 틱 증가
  }, 500); // 0.5초 간격으로 소리 패턴을 무한 반복
} // 신디사이저 재생 함수 종료

// 재생 중인 신디사이저 자원 해제 루틴
function stopAlarmSynth() { // 사운드 중단 함수
  if (alarmIntervalId) { // 인터벌 루프가 활성화되어 있을 때
    clearInterval(alarmIntervalId); // 타이머 폭파
    alarmIntervalId = null; // 초기화
  } // 조건 종료
  
  audioOscillators.forEach(osc => { // 생성 보관된 모든 발진기 목록 루프
    try { // 안전 정지 예외처리 시작
      osc.stop(); // 즉시 정지
      osc.disconnect(); // 연결 해제하여 오디오 그래프 정리
    } catch (e) { // 오실레이터가 이미 꺼져 에러난 경우
      // 에러 무시
    } // 처리 끝
  }); // 루프 종료
  audioOscillators = []; // 오실레이터 목록 메모리 초기화
  
  if (audioGainNode) { // 마스터 게인이 연결되어 있을 때
    audioGainNode.disconnect(); // 최종 디바이스와 차단
    audioGainNode = null; // 메모리 소거
  } // 조건문 종료
} // 사운드 중단 함수 종료

// 알람 해제 및 닫기 처리
triggerDismissBtn.addEventListener('click', () => { // 닫기 클릭 리스너
  dismissAlarm(); // 알람 끄기 비즈니스 함수 수행
}); // 이벤트 종료

function dismissAlarm() { // 해제 함수
  stopAlarmSynth(); // 소리 엔진 소거
  alarmTriggerScreen.classList.remove('active'); // 전체화면 팝업 숨김
  
  if (activeAlarm) { // 액티브 알람 정보가 지정되어 있다면
    // 만약 요일별 반복이 전혀 정해지지 않은 단발성(매일/반복 없음) 알람일 경우
    if (activeAlarm.weekdays && activeAlarm.weekdays.length === 0) { // 단발성 알람
      const targetAlarm = alarms.find(a => a.id === activeAlarm.id); // 알람 어레이에서 원 객체를 검색
      if (targetAlarm) { // 검출되었다면
        targetAlarm.active = false; // 다시 울리지 않도록 오프(비활성) 처리
        saveAlarmsToStorage(); // 로컬 스토리지에 세이브
        renderAlarms(); // 리스트 갱신
      } // 조건문 마침
    } // 조건문 마침
  } // 조건문 마침
  
  activeAlarm = null; // 활성 변수 초기화
} // 해제 함수 마침

// 스누즈 재작동 타이머 예약 처리
triggerSnoozeBtn.addEventListener('click', () => { // 스누즈 버튼 클릭 시
  if (!activeAlarm) return; // 활성 상태 객체가 없으면 조기 반환
  
  const snoozeMins = activeAlarm.snoozeMinutes; // 설정했던 스누즈 간격분 읽기
  if (snoozeMins === 0) { // 스누즈가 0분(해제)로 설정된 경우
    dismissAlarm(); // 곧바로 즉시 해제 절차 수행
    return; // 반환
  } // 조건 종료
  
  stopAlarmSynth(); // 울리던 소리는 일단 소거
  alarmTriggerScreen.classList.remove('active'); // 전체화면 가림막 팝업 해제
  
  const now = new Date(); // 현재 시간 인스턴스 획득
  const snoozeTime = new Date(now.getTime() + snoozeMins * 60 * 1000); // 현재 시각에 지정 밀리초 시간을 증산하여 스누즈 시각 생성
  
  const tempSnooze = { // 가상의 임시 스누즈 알람 구조체 조립
    id: Date.now(), // 구분 고유 ID
    hour: snoozeTime.getHours(), // 스누즈 지정 시
    minute: snoozeTime.getMinutes(), // 스누즈 지정 분
    name: `${activeAlarm.name} (스누즈 ${snoozeMins}분)`, // 이름 뒤에 표기 덧붙임
    soundType: activeAlarm.soundType, // 소리 그대로 유지
    snoozeMinutes: snoozeMins, // 정보 복사
    weekdays: [] // 1회성이므로 요일 제한 없음
  }; // 구조체 완성
  
  snoozeAlarms.push(tempSnooze); // 스누즈 동작 대기 어레이에 기재 등록
  
  alert(`${snoozeMins}분 뒤에 알람이 다시 울립니다.`); // 사용자 대상 간편 팝업 피드백 출력
  
  activeAlarm = null; // 활성 변수 비우기
}); // 스누즈 이벤트 종료


// ========================================== // 타이머 구현 로직 섹션
// ========================================== // 타이머 시간 설정 한계점 제약 조건 체크 함수
function getTimerInputsValue() { // 입력 값 추출 함수
  const h = Math.max(0, parseInt(timerHour.value) || 0); // 최소 0 보장의 시
  const m = Math.max(0, parseInt(timerMin.value) || 0); // 최소 0 보장의 분
  const s = Math.max(0, parseInt(timerSec.value) || 0); // 최소 0 보장의 초
  return (h * 3600) + (m * 60) + s; // 총합 초 단위 값 환산하여 반환
} // 값 추출 함수 마침

function formatSeconds(totalSeconds) { // 초 단위를 시간 문자열로 복구하는 포맷터
  const h = Math.floor(totalSeconds / 3600); // 시 구하기
  const m = Math.floor((totalSeconds % 3600) / 60); // 분 구하기
  const s = totalSeconds % 60; // 초 구하기
  
  const strH = String(h).padStart(2, '0'); // 포맷
  const strM = String(m).padStart(2, '0'); // 포맷
  const strS = String(s).padStart(2, '0'); // 포맷
  return `${strH}:${strM}:${strS}`; // 연결 반환
} // 포맷터 종료

function updateTimerCircle(remaining, total) { // 타이머 서클 갱신 함수
  const progress = total > 0 ? remaining / total : 0; // 비율 산출
  const totalLength = 565.48; // 원 둘레 상수값 (r=90 기준)
  const offset = totalLength * (1 - progress); // 줄어들 오프셋 길이 역계산
  timerProgressBar.style.strokeDashoffset = offset; // SVG 원형 요소 속성에 바인딩
} // 서클 갱신 마침

timerStartBtn.addEventListener('click', () => { // 타이머 시작 버튼
  if (timerIsRunning) return; // 실행 중이면 조기 무시
  
  if (timerRemaining === 0) { // 처음 구동을 개시하는 상태일 경우
    timerDuration = getTimerInputsValue(); // 스피너 입력값으로부터 총 작동 초 합산
    timerRemaining = timerDuration; // 남은 시간 변수에 대입
  } // 조건 종료
  
  if (timerRemaining <= 0) { // 0초로 작동 시
    alert('타이머 시간을 설정해 주세요.'); // 주의 팝업 출력
    return; // 차단
  } // 조건문 마침
  
  timerIsRunning = true; // 플래그 활성화
  timerInputs.classList.add('hidden'); // 스피너 입력 상자 그룹 가리기
  timerNumericDisplay.classList.remove('hidden'); // 시간 문자 판넬 렌더링 활성
  timerNumericDisplay.textContent = formatSeconds(timerRemaining); // 텍스트 적용
  
  timerStartBtn.classList.add('hidden'); // 시작 버튼 비가시화
  timerPauseBtn.classList.remove('hidden'); // 일시 정지 버튼 가시화
  
  timerIntervalId = setInterval(() => { // 1초씩 줄어드는 간격 시작
    timerRemaining--; // 1초씩 마이너스
    timerNumericDisplay.textContent = formatSeconds(timerRemaining); // 화면 갱신
    updateTimerCircle(timerRemaining, timerDuration); // SVG 갱신
    
    if (timerRemaining <= 0) { // 완료 시점 도달 시
      clearInterval(timerIntervalId); // 반복 차단
      timerIsRunning = false; // 플래그 끄기
      playTimerCompleteSound(); // 타이머 완료 알림음 연주 실행
      alert('타이머가 완료되었습니다!'); // 모달 알림창 출력
      resetTimer(); // 타이머 상태 및 돔 원상복구 초기화
    } // 완료문 종료
  }, 1000); // 1000ms 설정
}); // 리스너 종료

timerPauseBtn.addEventListener('click', () => { // 타이머 멈춤 버튼
  clearInterval(timerIntervalId); // 인터벌 타이머 즉시 정지
  timerIsRunning = false; // 플래그 꺼서 멈춤 표시
  timerStartBtn.classList.remove('hidden'); // 다시 시작 버튼 보임
  timerPauseBtn.classList.add('hidden'); // 일시정지 숨김
}); // 리스너 종료

timerResetBtn.addEventListener('click', () => { // 초기화 리셋 단추
  resetTimer(); // 초기화 대통합 함수 호출
}); // 리스너 종료

function resetTimer() { // 타이머 완전 복구 초기화 함수
  clearInterval(timerIntervalId); // 인터벌 차단
  timerIsRunning = false; // 플래그 리셋
  timerDuration = 0; // 초 리셋
  timerRemaining = 0; // 초 리셋
  
  timerInputs.classList.remove('hidden'); // 입력 필드 노출
  timerNumericDisplay.classList.add('hidden'); // 수치 텍스트 숨김
  timerStartBtn.classList.remove('hidden'); // 시작 노출
  timerPauseBtn.classList.add('hidden'); // 일시정지 숨김
  
  timerProgressBar.style.strokeDashoffset = 0; // SVG 초기 충만 상태로 복귀
} // 초기화 함수 마침

function playTimerCompleteSound() { // 타이머 완료 알림음 합성
  if (!audioCtx) { // 오디오 컨텍스트 널체크
    audioCtx = new (window.AudioContext || window.webkitAudioContext)(); // 컨텍스트 가동
  } // 마침
  
  const now = audioCtx.currentTime; // 시각
  const osc = audioCtx.createOscillator(); // 발진기
  const gain = audioCtx.createGain(); // 게인
  
  osc.type = 'triangle'; // 가벼운 삼각파
  osc.frequency.setValueAtTime(660, now); // 660헤르츠 진동수
  
  gain.gain.setValueAtTime(0.4, now); // 0.4 크기 시작
  gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2); // 감쇠
  
  osc.connect(gain); // 결합
  gain.connect(audioCtx.destination); // 스피커 연결
  
  osc.start(now); // 소리 출력
  osc.stop(now + 1.3); // 정지 스케줄
} // 알림음 함수 종료


// ========================================== // 스톱워치 구현 로직 섹션
// ========================================== // 스톱워치 타임스탬프 형식 변형 포맷터
function formatStopwatchTime(ms) { // 십진수 밀리초 값 포맷터
  const totalSeconds = ms / 1000; // 초 변환
  const m = Math.floor(totalSeconds / 60); // 분 단위 추출
  const s = Math.floor(totalSeconds % 60); // 초 단위 추출
  const centiseconds = Math.floor((ms % 1000) / 10); // 소수점 이하 두자리 백분율 초 가공
  
  const strM = String(m).padStart(2, '0'); // 분 형식
  const strS = String(s).padStart(2, '0'); // 초 형식
  const strC = String(centiseconds).padStart(2, '0'); // 백분율 초 형식
  
  return `${strM}:${strS}.${strC}`; // 00:00.00 형식으로 스트링 조립 반환
} // 포맷터 종료

function updateStopwatch() { // 스톱워치 드로잉 프레임 업데이트 루틴
  const currentTime = performance.now(); // 하드웨어 정밀 시간 획득
  const diff = currentTime - swStartTime; // 구동 시각과의 격차 밀리초 산출
  const total = swElapsedTime + diff; // 총 누적 정밀 밀리초 계산
  
  swTimeDisplay.textContent = formatStopwatchTime(total); // 화면 실시간 기재
  
  swRafId = requestAnimationFrame(updateStopwatch); // 브라우저 주사율에 맞춰 자연스럽게 재귀 호출
} // 업데이트 루틴 마침

swStartBtn.addEventListener('click', () => { // 스톱워치 시작 단추 클릭
  if (swIsRunning) return; // 이미 작동 중이면 패스
  
  swIsRunning = true; // 플래그 활성화
  swStartTime = performance.now(); // 시각 도장을 지금 정밀 시간으로 고정
  
  swStartBtn.classList.add('hidden'); // 시작버튼 숨김
  swPauseBtn.classList.remove('hidden'); // 일시정지 노출
  swLapBtn.disabled = false; // 랩 기록 탭 단추 기능 언락
  
  swRafId = requestAnimationFrame(updateStopwatch); // 초정밀 갱신 기동
}); // 이벤트 종료

swPauseBtn.addEventListener('click', () => { // 스톱워치 멈춤 버튼 클릭
  if (!swIsRunning) return; // 정지상태이면 통과
  
  swIsRunning = false; // 플래그 끄기
  cancelAnimationFrame(swRafId); // 렌더링 루프 강제 차단
  
  const stopTime = performance.now(); // 정지 시점 시각 도장
  swElapsedTime += (stopTime - swStartTime); // 방금 흐른 시간을 누적 경과 시간에 결산 합산
  
  swStartBtn.classList.remove('hidden'); // 다시 시작 복구
  swPauseBtn.classList.add('hidden'); // 멈춤 숨김
  swLapBtn.disabled = true; // 랩 기능 비활성화
}); // 이벤트 종료

swResetBtn.addEventListener('click', () => { // 초기화 리셋
  swIsRunning = false; // 정지
  cancelAnimationFrame(swRafId); // 루프 폭파
  
  swStartTime = 0; // 타임스탬프 원점 회귀
  swElapsedTime = 0; // 누적 회귀
  swLastLapTime = 0; // 랩타임 기준점 리셋
  swLapCount = 0; // 카운터 리셋
  
  swTimeDisplay.textContent = '00:00.00'; // 숫자 표기부 리셋
  
  swStartBtn.classList.remove('hidden'); // 시작 버튼 컴백
  swPauseBtn.classList.add('hidden'); // 일시정지 오프
  swLapBtn.disabled = true; // 랩버튼 비활성화
  
  lapsListBody.innerHTML = ''; // 누적 기록표 완전 삭제
}); // 이벤트 종료

swLapBtn.addEventListener('click', () => { // 랩 기록 버튼 클릭
  if (!swIsRunning) return; // 정지 중이면 방어
  
  const now = performance.now(); // 순간 시각
  const currentTotal = swElapsedTime + (now - swStartTime); // 현 순간 전체 경과시간 계산
  const lapDuration = currentTotal - swLastLapTime; // 지난 랩 기록 기준점과의 순수 간격 차이 계산
  
  swLastLapTime = currentTotal; // 다음 랩타임 추출 기준점을 현 타임으로 이전
  swLapCount++; // 개수 카운터 1 증가
  
  const tr = document.createElement('tr'); // 표 안의 행 생성
  tr.innerHTML = `
    <td>#${swLapCount}</td>
    <td>${formatStopwatchTime(lapDuration)}</td>
    <td>${formatStopwatchTime(currentTotal)}</td>
  `; // 칼럼 단위 정보 입력
  
  lapsListBody.insertBefore(tr, lapsListBody.firstChild); // 새로운 기록이 스크롤 위쪽에 먼저 올라오도록 첫 자식 앞에 끼워넣기
}); // 리스너 종료


// ========================================== // 이벤트 및 다이얼로그 모음 리스너 정의
function setupEventListeners() { // 모든 이벤트 연결 중심점 함수
  addAlarmBtn.addEventListener('click', () => openAlarmModal(null)); // 신규 알람 작성 창 오픈 연결
  modalClose.addEventListener('click', closeAlarmModal); // 편집창 상단 X버튼 연결
  alarmModalCancel.addEventListener('click', closeAlarmModal); // 취소 버튼 연결
  
  // 외부 여백 클릭 시 창이 꺼지도록 구성하여 접근성 향상
  alarmModal.addEventListener('click', (e) => { // 외부 영역 리스너
    if (e.target === alarmModal) { // 정확하게 배경 레이어를 클릭했다면
      closeAlarmModal(); // 닫기 실행
    } // 조건 마침
  }); // 리스너 종료
} // 중심점 함수 종료

// 프로그램 바디 로드 시 부팅 시작점 가동
window.addEventListener('DOMContentLoaded', initApp); // DOM 완비 시점 구동 실행
// ========================================== // 전체 스크립트 작성 완료
