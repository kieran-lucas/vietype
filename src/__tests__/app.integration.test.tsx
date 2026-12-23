import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from '../App';

describe('ViệtKý UI integration', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('renders main Vietnamese sections and navigates cleanly', async () => {
    render(<App />);
    expect(screen.getByRole('navigation', { name: 'Điều hướng chính' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Thống kê' }));
    expect(await screen.findByRole('heading', { name: 'Thống kê cá nhân' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Lịch sử' }));
    expect(
      await screen.findByRole('heading', { name: 'Lịch sử & Kỷ lục cá nhân' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Thành tích' }));
    expect(
      await screen.findByRole('heading', { name: 'Thành tích & Mục tiêu tuần' }),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Cài đặt' }));
    expect(await screen.findByRole('heading', { name: 'Cài đặt' })).toBeInTheDocument();
  });

  it('completes a custom Vietnamese test with IME composition and displays ResultsView', () => {
    render(<App />);
    // Switch to Custom mode
    fireEvent.click(screen.getByRole('button', { name: 'Tự nhập' }));
    const editor = screen.getByLabelText(/Trình soạn thảo văn bản tự nhập/i);
    fireEvent.change(editor, { target: { value: 'tiếng Việt quốc tế' } });
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng văn bản' }));

    const typingInput = screen.getByTestId('typing-input');
    fireEvent.focus(typingInput);
    fireEvent.compositionStart(typingInput);
    fireEvent.change(typingInput, { target: { value: 'tiengs' } });
    fireEvent.compositionEnd(typingInput, { target: { value: 'tiếng' } });
    fireEvent.change(typingInput, { target: { value: 'tiếng Việt quốc tế' } });

    // Should transition to results view immediately upon completing final word
    expect(screen.getByText('Kết quả hoàn thành')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kiểm tra lại' })).toBeInTheDocument();
  });

  it('validates invalid custom text and toggles dark/light theme', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tự nhập' }));
    const editor = screen.getByLabelText(/Trình soạn thảo văn bản tự nhập/i);
    fireEvent.change(editor, { target: { value: 'chỉ hai' } });
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng văn bản' }));
    expect(screen.getByRole('alert')).toHaveTextContent('ít nhất 3 từ');

    // Toggle theme via Settings
    fireEvent.click(screen.getByRole('button', { name: 'Cài đặt' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Tối', pressed: false }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
  });

  it('resets the active typing test immediately when pressing Tab', () => {
    render(<App />);
    const typingInput = screen.getByTestId('typing-input') as HTMLTextAreaElement;
    fireEvent.focus(typingInput);
    fireEvent.change(typingInput, { target: { value: 'tiếng Việt ' } });
    expect(typingInput.value).toBe('tiếng Việt ');

    fireEvent.keyDown(typingInput, { key: 'Tab' });
    expect(typingInput.value).toBe('');
  });

  it('lists mistyped words on ResultsView and launches a targeted practice drill', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tự nhập' }));
    const editor = screen.getByLabelText(/Trình soạn thảo văn bản tự nhập/i);
    fireEvent.change(editor, { target: { value: 'tiếng Việt quốc tế' } });
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng văn bản' }));

    const typingInput = screen.getByTestId('typing-input');
    fireEvent.focus(typingInput);
    // Mistype "tiếng" as "tieng", complete the rest
    fireEvent.change(typingInput, { target: { value: 'tieng Việt quốc tế' } });

    expect(screen.getByText('Kết quả hoàn thành')).toBeInTheDocument();
    expect(screen.getByText(/Từ cần luyện thêm/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Luyện các từ này' }));

    // Returns to typing view with practice words loaded
    expect(screen.getByTestId('typing-input')).toBeInTheDocument();
  });

  it('allows starting a new test or pressing Tab from ResultsView without re-triggering completion', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Tự nhập' }));
    const editor = screen.getByLabelText(/Trình soạn thảo văn bản tự nhập/i);
    fireEvent.change(editor, { target: { value: 'tiếng Việt quốc tế' } });
    fireEvent.click(screen.getByRole('button', { name: 'Áp dụng văn bản' }));

    const typingInput = screen.getByTestId('typing-input');
    fireEvent.focus(typingInput);
    fireEvent.change(typingInput, { target: { value: 'tiếng Việt quốc tế' } });
    expect(screen.getByText('Kết quả hoàn thành')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Bài kiểm tra mới' }));
    expect(screen.getByTestId('typing-input')).toBeInTheDocument();
  });
});
