import { playKeystrokeSound } from '../audio/sound';
import { DEFAULT_SETTINGS } from '../storage/persistence';
import type {
  CaretStyleOption,
  Difficulty,
  FontSizeOption,
  TestMode,
  TextDensityOption,
  ThemePreference,
  UserSettings,
} from '../types/typing';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (next: UserSettings) => void;
}

export function SettingsView({ settings, onUpdateSettings }: SettingsViewProps) {
  const patch = (partial: Partial<UserSettings>) => {
    onUpdateSettings({ ...settings, ...partial });
  };

  return (
    <section aria-label="Cài đặt và cá nhân hóa">
      <div className="section-head">
        <div>
          <div className="eyebrow">Tùy biến không gian gõ</div>
          <h1 className="section-title">Cài đặt</h1>
          <p className="section-subtitle">
            Mọi tùy chọn được lưu tự động trên thiết bị của bạn.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-sm"
          onClick={() => onUpdateSettings({ ...DEFAULT_SETTINGS })}
        >
          Khôi phục mặc định
        </button>
      </div>

      <div className="panel panel-pad" style={{ marginBottom: 24 }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>
          Giao diện & Hiển thị
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Chủ đề màu sắc</div>
            <div className="setting-desc">
              Chọn giao diện sáng, tối hoặc đồng bộ theo hệ điều hành.
            </div>
          </div>
          <div className="control-group" role="group" aria-label="Chủ đề màu sắc">
            {(
              [
                ['light', 'Sáng'],
                ['dark', 'Tối'],
                ['system', 'Hệ thống'],
              ] as Array<[ThemePreference, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="seg-btn"
                aria-pressed={settings.theme === val}
                onClick={() => patch({ theme: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Cỡ chữ vùng gõ</div>
            <div className="setting-desc">
              Điều chỉnh kích thước chữ hiển thị trong quá trình kiểm tra.
            </div>
          </div>
          <div className="control-group" role="group" aria-label="Cỡ chữ vùng gõ">
            {(
              [
                ['small', 'Nhỏ'],
                ['medium', 'Vừa'],
                ['large', 'Lớn'],
              ] as Array<[FontSizeOption, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="seg-btn"
                aria-pressed={settings.fontSize === val}
                onClick={() => patch({ fontSize: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Mật độ dòng văn bản</div>
            <div className="setting-desc">
              Khoảng cách dòng thoáng giúp dấu thanh tiếng Việt rõ ràng và dễ đọc.
            </div>
          </div>
          <div className="control-group" role="group" aria-label="Mật độ dòng">
            {(
              [
                ['compact', 'Gọn'],
                ['comfortable', 'Tiêu chuẩn'],
                ['spacious', 'Thoáng'],
              ] as Array<[TextDensityOption, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="seg-btn"
                aria-pressed={settings.textDensity === val}
                onClick={() => patch({ textDensity: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Kiểu con trỏ (Caret)</div>
            <div className="setting-desc">
              Chọn kiểu dấu nháy hiển thị vị trí ký tự đang gõ.
            </div>
          </div>
          <div className="control-group" role="group" aria-label="Kiểu con trỏ">
            {(
              [
                ['line', 'Vạch dọc'],
                ['block', 'Khối'],
                ['underline', 'Gạch chân'],
              ] as Array<[CaretStyleOption, string]>
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                className="seg-btn"
                aria-pressed={settings.caretStyle === val}
                onClick={() => patch({ caretStyle: val })}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Giảm chuyển động</div>
            <div className="setting-desc">
              Tắt hiệu ứng nhấp nháy con trỏ và cuộn mượt để hạn chế gây xao nhãng.
            </div>
          </div>
          <button
            type="button"
            className="seg-btn"
            aria-pressed={settings.reducedMotion}
            onClick={() => patch({ reducedMotion: !settings.reducedMotion })}
          >
            {settings.reducedMotion ? 'Đang bật' : 'Đang tắt'}
          </button>
        </div>
      </div>

      <div className="panel panel-pad" style={{ marginBottom: 24 }}>
        <div className="eyebrow" style={{ marginBottom: 8 }}>
          Âm thanh & Mặc định kiểm tra
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Âm thanh gõ phím nhẹ</div>
            <div className="setting-desc">
              Tắt theo mặc định. Tạo âm thanh nội bộ qua Web Audio, không cần kết nối mạng.
            </div>
          </div>
          <button
            type="button"
            className="seg-btn"
            aria-pressed={settings.soundEnabled}
            onClick={() => {
              const next = !settings.soundEnabled;
              patch({ soundEnabled: next });
              if (next) {
                playKeystrokeSound(settings.soundVolume, false);
              }
            }}
          >
            {settings.soundEnabled ? 'Đang bật' : 'Đang tắt'}
          </button>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Âm lượng phản hồi</div>
            <div className="setting-desc">
              Mức hiện tại: {Math.round(settings.soundVolume * 100)}%
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <input
              type="range"
              min={0.05}
              max={1}
              step={0.05}
              aria-label="Âm lượng phản hồi gõ phím"
              disabled={!settings.soundEnabled}
              value={settings.soundVolume}
              onChange={(e) => patch({ soundVolume: Number(e.target.value) })}
            />
            <button
              type="button"
              className="btn btn-sm"
              disabled={!settings.soundEnabled}
              onClick={() => playKeystrokeSound(settings.soundVolume, false)}
            >
              Nghe thử
            </button>
          </div>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Chế độ kiểm tra mặc định</div>
            <div className="setting-desc">
              Chế độ được chọn sẵn khi mở ứng dụng.
            </div>
          </div>
          <select
            className="select-input"
            aria-label="Chế độ kiểm tra mặc định"
            value={settings.defaultMode}
            onChange={(e) => patch({ defaultMode: e.target.value as TestMode })}
          >
            <option value="time">Thời gian</option>
            <option value="words">Số từ</option>
            <option value="paragraph">Đoạn văn</option>
            <option value="custom">Tự nhập</option>
          </select>
        </div>

        <div className="setting-row">
          <div>
            <div className="setting-label">Độ khó mặc định</div>
            <div className="setting-desc">
              Mức độ từ vựng và dấu thanh khởi tạo mặc định.
            </div>
          </div>
          <select
            className="select-input"
            aria-label="Độ khó mặc định"
            value={settings.defaultDifficulty}
            onChange={(e) => patch({ defaultDifficulty: e.target.value as Difficulty })}
          >
            <option value="de">Dễ</option>
            <option value="vua">Vừa</option>
            <option value="kho">Khó</option>
          </select>
        </div>
      </div>
    </section>
  );
}
