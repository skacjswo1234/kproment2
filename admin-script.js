// 관리자 페이지 JavaScript

// 전역 변수
let inquiries = [];

// DOM 요소
const loginScreen = document.getElementById('login-screen');
const adminDashboard = document.getElementById('admin-dashboard');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const sidebar = document.getElementById('sidebar');
const menuItems = document.querySelectorAll('.menu-item');
const tabContents = document.querySelectorAll('.tab-content');
const inquiriesList = document.getElementById('inquiries-list');
const inquiriesLoading = document.getElementById('inquiries-loading');
const refreshBtn = document.getElementById('refresh-inquiries');
const passwordForm = document.getElementById('password-form');
const passwordMessage = document.getElementById('password-message');
const inquiryModal = document.getElementById('inquiry-modal');
const modalClose = document.getElementById('modal-close');
const inquiryDetails = document.getElementById('inquiry-details');

// 초기화
document.addEventListener('DOMContentLoaded', function() {
  // 로그인 폼 이벤트
  loginForm.addEventListener('submit', handleLogin);
  
  // 모바일 메뉴 토글
  mobileMenuToggle.addEventListener('click', toggleMobileMenu);
  
  // 메뉴 아이템 클릭
  menuItems.forEach(item => {
    item.addEventListener('click', () => {
      const tab = item.dataset.tab;
      if (tab === 'logout') {
        handleLogout();
      } else {
        switchTab(tab);
      }
    });
  });
  
  // 새로고침 버튼
  refreshBtn.addEventListener('click', loadInquiries);
  
  // 비밀번호 변경 폼
  passwordForm.addEventListener('submit', handlePasswordChange);
  
  // 모달 닫기
  modalClose.addEventListener('click', closeModal);
  inquiryModal.addEventListener('click', (e) => {
    if (e.target === inquiryModal) {
      closeModal();
    }
  });
  
  // 세션 확인
  checkSession();
});

// 로그인 처리
async function handleLogin(e) {
  e.preventDefault();
  
  const password = document.getElementById('password').value;
  
  try {
    const response = await fetch('/api/admin-login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ password })
    });
    
    const result = await response.json();
    
    if (result.success) {
      localStorage.setItem('adminLoggedIn', 'true');
      showDashboard();
      loadInquiries();
    } else {
      showLoginError(result.message);
    }
  } catch (error) {
    console.error('로그인 오류:', error);
    showLoginError('로그인 중 오류가 발생했습니다.');
  }
}

// 로그인 에러 표시
function showLoginError(message) {
  loginError.textContent = message;
  loginError.style.display = 'block';
  setTimeout(() => {
    loginError.style.display = 'none';
  }, 5000);
}

// 대시보드 표시
function showDashboard() {
  loginScreen.classList.add('hidden');
  adminDashboard.classList.remove('hidden');
}

// 로그인 화면 표시
function showLogin() {
  adminDashboard.classList.add('hidden');
  loginScreen.classList.remove('hidden');
  localStorage.removeItem('adminLoggedIn');
}

// 세션 확인
function checkSession() {
  const loggedIn = localStorage.getItem('adminLoggedIn') === 'true';
  if (loggedIn) {
    showDashboard();
    loadInquiries();
  }
}

// 모바일 메뉴 토글
function toggleMobileMenu() {
  mobileMenuToggle.classList.toggle('active');
  sidebar.classList.toggle('open');
}

// 탭 전환
function switchTab(tabName) {
  // 메뉴 아이템 활성화
  menuItems.forEach(item => {
    item.classList.remove('active');
    if (item.dataset.tab === tabName) {
      item.classList.add('active');
    }
  });
  
  // 탭 콘텐츠 전환
  tabContents.forEach(tab => {
    tab.classList.remove('active');
  });
  
  const activeTab = document.getElementById(`${tabName}-tab`);
  if (activeTab) {
    activeTab.classList.add('active');
  }
  
  // 모바일에서 사이드바 닫기
  if (window.innerWidth <= 768) {
    mobileMenuToggle.classList.remove('active');
    sidebar.classList.remove('open');
  }
}

// 문의리스트 로드
async function loadInquiries() {
  
  inquiriesLoading.style.display = 'block';
  inquiriesList.innerHTML = '';
  
  try {
    const response = await fetch('/api/admin-inquiries', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({})
    });
    
    const result = await response.json();
    
    if (result.success) {
      inquiries = result.inquiries;
      displayInquiries();
    } else {
      inquiriesList.innerHTML = '<div class="error-message">문의리스트를 불러올 수 없습니다.</div>';
    }
  } catch (error) {
    console.error('문의리스트 로드 오류:', error);
    inquiriesList.innerHTML = '<div class="error-message">문의리스트를 불러오는 중 오류가 발생했습니다.</div>';
  } finally {
    inquiriesLoading.style.display = 'none';
  }
}

// 문의리스트 표시
function displayInquiries() {
  if (inquiries.length === 0) {
    inquiriesList.innerHTML = '<div class="message">등록된 문의가 없습니다.</div>';
    return;
  }
  
  inquiriesList.innerHTML = inquiries.map((inquiry, index) => `
    <div class="inquiry-card" onclick="showInquiryDetail('${inquiry.sessionId}')">
      <div class="inquiry-header">
        <div class="inquiry-session">
          <strong>번호 #${inquiry.bookingId || (inquiries.length - index)}</strong> | 
          ${inquiry.name} | 
          ${inquiry.phone}
        </div>
        <div class="inquiry-date">${formatDate(inquiry.createdAt)}</div>
      </div>
      <div class="inquiry-summary">
        총 ${inquiry.totalQuestions}개 질문에 답변 완료
        ${inquiry.email ? ` | 이메일: ${inquiry.email}` : ''}
      </div>
      <div class="inquiry-answers">
        ${inquiry.answers.slice(0, 3).map(answer => `
          <div class="answer-item">
            <div class="answer-question">${answer.questionText}</div>
            <div class="answer-text">${answer.answerText}</div>
            <div class="answer-category">${answer.answerCategory}</div>
          </div>
        `).join('')}
        ${inquiry.answers.length > 3 ? '<div class="answer-item">... 더보기</div>' : ''}
      </div>
    </div>
  `).join('');
}

// 문의 상세 표시
function showInquiryDetail(sessionId) {
  const inquiry = inquiries.find(i => i.sessionId === sessionId);
  if (!inquiry) return;
  
  inquiryDetails.innerHTML = `
    <div class="inquiry-detail">
      <div class="detail-header">
        <h3>번호 #${inquiry.bookingId || 'N/A'} - ${inquiry.name}</h3>
        <p><strong>전화번호:</strong> ${inquiry.phone}</p>
        ${inquiry.email ? `<p><strong>이메일:</strong> ${inquiry.email}</p>` : ''}
        <p><strong>등록일:</strong> ${formatDate(inquiry.createdAt)}</p>
        <p><strong>상담유형:</strong> ${getConsultationType(inquiry.consultationType)}</p>
        <p><strong>상태:</strong> ${getStatusLabel(inquiry.status)}</p>
        <p>총 ${inquiry.totalQuestions}개 질문에 답변</p>
      </div>
      <div class="detail-answers">
        ${inquiry.answers.map((answer) => `
          <div class="detail-answer">
            <div class="answer-number">Q${answer.questionId}</div>
            <div class="answer-content">
              <div class="answer-question">${answer.questionText}</div>
              <div class="answer-text">${answer.answerText}</div>
              <div class="answer-category">카테고리: ${answer.answerCategory}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
  
  inquiryModal.style.display = 'block';
}

// 상담 유형 레이블
function getConsultationType(type) {
  const types = {
    'phone': '전화상담',
    'meeting': '대면상담',
    'video': '화상상담'
  };
  return types[type] || '전화상담';
}

// 상태 레이블
function getStatusLabel(status) {
  const labels = {
    'pending': '대기중',
    'confirmed': '확인완료',
    'completed': '상담완료',
    'cancelled': '취소됨'
  };
  return labels[status] || '대기중';
}

// 모달 닫기
function closeModal() {
  inquiryModal.style.display = 'none';
}

// 비밀번호 변경 처리
async function handlePasswordChange(e) {
  e.preventDefault();
  
  const currentPassword = document.getElementById('current-password').value;
  const newPassword = document.getElementById('new-password').value;
  const confirmPassword = document.getElementById('confirm-password').value;
  
  if (newPassword !== confirmPassword) {
    showPasswordMessage('새 비밀번호가 일치하지 않습니다.', 'error');
    return;
  }
  
  try {
    const response = await fetch('/api/admin-change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        currentPassword,
        newPassword
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      showPasswordMessage(result.message, 'success');
      passwordForm.reset();
    } else {
      showPasswordMessage(result.message, 'error');
    }
  } catch (error) {
    console.error('비밀번호 변경 오류:', error);
    showPasswordMessage('비밀번호 변경 중 오류가 발생했습니다.', 'error');
  }
}

// 비밀번호 메시지 표시
function showPasswordMessage(message, type) {
  passwordMessage.textContent = message;
  passwordMessage.className = `message ${type}`;
  passwordMessage.style.display = 'block';
  setTimeout(() => {
    passwordMessage.style.display = 'none';
  }, 5000);
}

// 로그아웃 처리
function handleLogout() {
  if (confirm('로그아웃 하시겠습니까?')) {
    showLogin();
  }
}

// 날짜 포맷팅 (UTC 시간을 한국 시간으로 변환하여 표시)
function formatDate(dateString) {
  if (!dateString) return '';
  
  let utcDate;
  
  // SQLite에서 반환되는 다양한 형식 처리
  if (typeof dateString === 'string') {
    // 이미 Z가 있으면 그대로 사용
    if (dateString.includes('Z')) {
      utcDate = new Date(dateString);
    } 
    // 공백으로 구분된 형식 (SQLite 기본 형식: 'YYYY-MM-DD HH:MM:SS')
    else if (dateString.includes(' ')) {
      // 'YYYY-MM-DD HH:MM:SS' -> 'YYYY-MM-DDTHH:MM:SSZ'로 변환하여 UTC로 인식
      utcDate = new Date(dateString.replace(' ', 'T') + 'Z');
    }
    // T로 구분된 형식이지만 Z가 없는 경우
    else if (dateString.includes('T')) {
      utcDate = new Date(dateString + 'Z');
    }
    // 그 외의 경우도 UTC로 간주
    else {
      utcDate = new Date(dateString + 'Z');
    }
  } else {
    utcDate = new Date(dateString);
  }
  
  // 유효한 날짜인지 확인
  if (isNaN(utcDate.getTime())) {
    console.warn('유효하지 않은 날짜:', dateString);
    return dateString; // 변환 실패 시 원본 반환
  }
  
  // 한국 시간대(Asia/Seoul)로 변환하여 표시
  return utcDate.toLocaleString('ko-KR', {
    timeZone: 'Asia/Seoul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
}

// 윈도우 리사이즈 이벤트
window.addEventListener('resize', function() {
  if (window.innerWidth > 768) {
    mobileMenuToggle.classList.remove('active');
    sidebar.classList.remove('open');
  }
});

// ESC 키로 모달 닫기
document.addEventListener('keydown', function(e) {
  if (e.key === 'Escape') {
    closeModal();
  }
});
