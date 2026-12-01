import {render,screen} from '@testing-library/react';
import {it,expect,vi} from 'vitest';
import RecoveryBoundary from './RecoveryBoundary';
it('정상 업무 화면을 그대로 표시한다',()=>{render(<RecoveryBoundary><h1>업무 화면</h1></RecoveryBoundary>);expect(screen.getByRole('heading',{name:'업무 화면'})).toBeVisible();});
it('지연된 화면 모듈 오류가 빈 화면 대신 사용자 복구와 결과 확인을 안내한다',()=>{
 const log=vi.spyOn(console,'error').mockImplementation(()=>{});
 function FailedPage():never {throw new Error('Failed to fetch dynamically imported module: private test trace');}
 try {render(<RecoveryBoundary><FailedPage/></RecoveryBoundary>);expect(screen.getByRole('heading',{name:'화면을 다시 열어 주세요'})).toBeVisible();expect(screen.getByRole('alert')).toHaveTextContent('자동으로 다시 실행하지 않습니다');expect(screen.getByRole('link',{name:'화면 다시 열기'})).toHaveAttribute('href',window.location.pathname+window.location.search);expect(screen.queryByText(/private test trace/)).not.toBeInTheDocument();}
 finally{log.mockRestore();}
});
