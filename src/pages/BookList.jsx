
import { useEffect, useState } from 'react';
import { getBooks, deleteBook } from '../services/bookApi';
import BookCard from '../components/BookCard';
import Modal from '../components/Modal';
import { FaMagnifyingGlass } from 'react-icons/fa6';
import './BookList.css';

// 한 페이지에 표시할 도서 개수
const BOOKS_PER_PAGE = 6;

// 화면에 표시할 페이지 번호 개수
const VISIBLE_PAGES = 6;

export default function BookList() {
  const [books, setBooks] = useState([]);
  const [totalElements, setTotalElements] = useState(0);
  const [pageCount, setPageCount] = useState(0);

  // 검색 상태
  const [keyword, setKeyword] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');

  // 페이지네이션 상태 (0부터 시작)
  const [currentPage, setCurrentPage] = useState(0);

  // 목록 및 삭제 상태
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [deletingId, setDeletingId] = useState(null);

  // 삭제 후 현재 페이지를 다시 불러오기 위한 키
  const [reloadKey, setReloadKey] = useState(0);

  // 삭제 모달 상태
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');

  const isDeleteModalOpen = deleteTarget !== null;

  // 1. 현재 페이지만 조회 (서버 페이지네이션)
  useEffect(() => {
    let active = true;

    async function fetchBooks() {
      try {
        setLoading(true);
        setError('');

        const data = await getBooks({
          page: currentPage,
          size: BOOKS_PER_PAGE,
          keyword: searchKeyword,
        });

        if (!data || !Array.isArray(data.content)) {
          throw new Error('도서 목록 응답 형식이 올바르지 않습니다.');
        }

        if (!active) return;

        setBooks(data.content);
        setTotalElements(data.totalElements);
        setPageCount(data.totalPages);

        // 삭제 등으로 현재 페이지가 사라진 경우 마지막 페이지로 보정
        if (data.totalPages > 0 && currentPage > data.totalPages - 1) {
          setCurrentPage(data.totalPages - 1);
        }
      } catch (err) {
        if (active) {
          setBooks([]);
          setTotalElements(0);
          setPageCount(0);
          setError(err.message || '도서 목록 조회에 실패했습니다.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchBooks();

    return () => {
      active = false;
    };
  }, [currentPage, searchKeyword, reloadKey]);

  // 2. 검색 버튼 또는 Enter 입력
  const handleSearch = (e) => {
    e.preventDefault();
    setSearchKeyword(keyword.trim());
    setCurrentPage(0);
  };

  // 3. 페이지 번호 표시 범위 계산
  const maxStartPage = Math.max(0, pageCount - VISIBLE_PAGES);

  const visibleStart =
    currentPage >= VISIBLE_PAGES - 1
      ? Math.min(currentPage, maxStartPage)
      : 0;

  const visiblePages = Array.from(
    { length: Math.min(VISIBLE_PAGES, pageCount) },
    (_, index) => visibleStart + index
  );

  const handlePageChange = (page) => {
    setCurrentPage(page);
  };

  // 8. 삭제 모달 열기
  const handleDelete = (book) => {
    if (deletingId !== null) return;

    setDeleteTarget(book);
    setDeleteError('');
  };

  // 9. 삭제 모달 닫기
  const handleCloseDeleteModal = () => {
    if (deletingId !== null) return;

    setDeleteTarget(null);
    setDeleteError('');
  };

  // 10. 도서 삭제 API 호출
  const handleConfirmDelete = async () => {
    if (!deleteTarget || deletingId !== null) return;

    const book = deleteTarget;

    try {
      setDeletingId(book.id);
      setDeleteError('');
      setError('');

      await deleteBook(book.id);

      setDeleteTarget(null);
      setReloadKey((k) => k + 1);   // 현재 페이지 다시 조회

    } catch (err) {
      setDeleteError(err.message || '도서 삭제에 실패했습니다.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="book-list">
      {/* 메인페이지 제목 */}
      <div className="book-list__heading">
        <div>
          <h1>나만의 작은 서재</h1>
          <p className="muted">
            등록된 도서를 확인하고 관리할 수 있습니다.
          </p>
        </div>
      </div>

      {/* 도서 개수 및 검색 영역 */}
      <div className="book-list__toolbar">
        <h2>전체 도서 ({books.length})</h2>

        <form
          className="book-list__search-form"
          role="search"
          onSubmit={handleSearch}
        >
          <div className="book-list__search-wrap">
            <input
              type="search"
              className="field__input book-list__search"
              placeholder="책 제목 또는 저자 검색"
              aria-label="도서 검색"
              value={keyword}
              onChange={(e) =>
                setKeyword(e.target.value)
              }
            />

            <FaMagnifyingGlass
              className="book-list__search-icon"
              aria-hidden="true"
            />
          </div>

          <button
            type="submit"
            className="book-list__search-button"
          >
            검색
          </button>
        </form>
      </div>

      {/* 도서 목록 조회 오류 */}
      {error && (
        <p className="notice notice--error" role="alert">
          {error}
        </p>
      )}

      {/* 도서 목록 */}
      {loading ? (
        <div className="loading" role="status">
          <span className="spinner" aria-hidden="true" />
          도서 목록을 불러오는 중입니다.
        </div>
      ) : books.length === 0 ? (
        <p className="notice notice--info">
          {searchKeyword
            ? '검색 결과가 없습니다.'
            : '등록된 도서가 없습니다.'}
        </p>
      ) : (
        <>
          {/* 현재 페이지의 도서 */}
          <div className="book-list__grid">
            {books.map((book) => (
              <article
                className="book-list__item"
                key={book.id}
              >
                <BookCard
                  book={book}
                  onDelete={handleDelete}
                  deleting={deletingId !== null}
                />
              </article>
            ))}
          </div>

          {/* 페이지네이션 */}
          {/* 도서가 1권 이상이면 페이지 번호 표시 */}
          {pageCount >= 1 && (
            <nav aria-label="도서 목록 페이지">
              <ul className="book-list__pagination">

                {/* 이전 페이지 버튼 */}
                <li
                  className={
                    currentPage === 0
                      ? 'book-list__pagination-disabled'
                      : ''
                  }
                >
                  <button
                    type="button"
                    disabled={currentPage === 0}
                    onClick={() =>
                      handlePageChange(currentPage - 1)
                    }
                  >
                    이전
                  </button>
                </li>

                {/* 최대 6개의 페이지 번호 표시 */}
                {visiblePages.map((page) => (
                  <li
                    key={page}
                    className={
                      `book-list__pagination-page ${
                        currentPage === page
                          ? 'book-list__pagination-active'
                          : ''
                      }`
                    }
                  >
                    <button
                      type="button"
                      aria-label={`${page + 1}페이지`}
                      aria-current={
                        currentPage === page
                          ? 'page'
                          : undefined
                      }
                      onClick={() =>
                        handlePageChange(page)
                      }
                    >
                      {page + 1}
                    </button>
                  </li>
                ))}

                {/* 다음 페이지 버튼 */}
                <li
                  className={
                    currentPage === pageCount - 1
                      ? 'book-list__pagination-disabled'
                      : ''
                  }
                >
                  <button
                    type="button"
                    disabled={currentPage === pageCount - 1}
                    onClick={() =>
                      handlePageChange(currentPage + 1)
                    }
                  >
                    다음
                  </button>
                </li>

              </ul>
            </nav>
          )}
        </>
      )}

      {/* 도서 삭제 모달 */}
      <Modal
        open={isDeleteModalOpen}
        title="도서 삭제"
        onClose={handleCloseDeleteModal}
        showCloseButton={false}
      >
        <div className="book-detail-delete-modal">
          <p>정말 이 도서를 삭제하시겠습니까?</p>

          <p className="book-detail-delete-warning">
            삭제한 도서는 복구할 수 없습니다.
          </p>

          {deleteError && (
            <p
              className="notice notice--error"
              role="alert"
            >
              {deleteError}
            </p>
          )}

          <div className="book-detail-delete-actions">
            <button
              type="button"
              className="btn btn--secondary"
              onClick={handleCloseDeleteModal}
              disabled={deletingId !== null}
            >
              취소
            </button>

            <button
              type="button"
              className="btn btn--danger"
              onClick={handleConfirmDelete}
              disabled={deletingId !== null}
            >
              {deletingId !== null
                ? '삭제 중...'
                : '삭제하기'}
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
