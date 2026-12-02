// Cloudflare Pages Functions - 상담 예약 API
export async function onRequestPost(context) {
  const { request, env } = context;
  
  try {
    const { sessionId, name, phone, email, consultationType, allAnswers } = await request.json();
    
    console.log('받은 데이터:', { sessionId, name, phone, allAnswers });
    
    if (!sessionId || !name || !phone) {
      return new Response(JSON.stringify({ error: '필수 필드가 누락되었습니다.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    const db = env['kproment2-db'];
    
    // 세션 존재 확인 또는 생성
    const sessionResult = await db.prepare(
      'SELECT id FROM consultation_sessions WHERE session_id = ?'
    ).bind(sessionId).first();
    
    if (!sessionResult) {
      // 세션 생성
      await db.prepare(
        'INSERT INTO consultation_sessions (session_id, status) VALUES (?, ?)'
      ).bind(sessionId, 'completed').run();
    }

    // 이미 예약된 세션이면 중복 저장하지 않음
    const existingBooking = await db.prepare(
      'SELECT id FROM consultation_bookings WHERE session_id = ?'
    ).bind(sessionId).first();

    if (existingBooking) {
      return new Response(JSON.stringify({
        success: true,
        bookingId: existingBooking.id,
        message: '이미 접수된 상담입니다.',
        alreadyBooked: true
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }

    // 모든 답변을 한 번에 저장 (재요청/더블클릭 시 중복 방지)
    if (allAnswers && Array.isArray(allAnswers) && allAnswers.length > 0) {
      console.log('전체 답변 저장 중...', allAnswers.length, '개');

      // 동일 세션에 이미 저장된 답변이 있으면 교체
      await db.prepare(
        'DELETE FROM user_answers WHERE session_id = ?'
      ).bind(sessionId).run();

      // questionId 기준 중복 제거 후 번호순 저장
      const uniqueAnswers = [];
      const seenIds = new Set();
      for (const answer of allAnswers) {
        const qid = parseInt(answer.questionId, 10);
        if (!qid || seenIds.has(qid)) continue;
        seenIds.add(qid);
        uniqueAnswers.push({ ...answer, questionId: qid });
      }
      uniqueAnswers.sort((a, b) => a.questionId - b.questionId);

      for (const answer of uniqueAnswers) {
        await db.prepare(
          'INSERT INTO user_answers (session_id, question_id, question_text, answer_text, answer_category) VALUES (?, ?, ?, ?, ?)'
        ).bind(
          sessionId,
          answer.questionId,
          answer.questionText,
          answer.answerText,
          answer.answerCategory
        ).run();
      }
      
      console.log('전체 답변 저장 완료:', uniqueAnswers.length, '개');
    }

    // 상담 예약 저장
    const result = await db.prepare(
      'INSERT INTO consultation_bookings (session_id, name, phone, email, consultation_type) VALUES (?, ?, ?, ?, ?)'
    ).bind(sessionId, name, phone, email || '', consultationType || 'phone').run();

    return new Response(JSON.stringify({ 
      success: true,
      bookingId: result.meta.last_row_id,
      message: '상담 예약이 완료되었습니다. 곧 연락드리겠습니다.'
    }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('상담 예약 오류:', error);
    return new Response(JSON.stringify({ error: '서버 오류가 발생했습니다.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
