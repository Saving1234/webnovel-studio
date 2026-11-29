import { TOOGOHADA_URL } from '../data/publishers.js'

function Footer() {
  return (
    <footer className="site-footer">
      <div>
        <strong>웹소설 저장소</strong>
        <p>작가지망생과 기성작가를 위한 장르 리포트 · 집필실 · 투고 정보</p>
      </div>
      <p className="footer-note">
        투고 출판사 정보 출처:{' '}
        <a href={TOOGOHADA_URL} target="_blank" rel="noreferrer">
          투고하다
        </a>
        . 계정·게시판·내 작품은 서버에, 공지사항·집필실·원고 저장소는 이 브라우저에만 저장됩니다.
      </p>
    </footer>
  )
}

export default Footer
