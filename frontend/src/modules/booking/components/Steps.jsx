export default function Steps({ current }) {
  return (
    <ol className="tcSteps" aria-label="Tiến trình đặt vé">
      {['Chọn ghế', 'Thanh toán', 'Nhận vé'].map((label, i) => (
        <li
          key={label}
          aria-current={i === current ? 'step' : undefined}
          className={i < current ? 'done' : ''}
        >
          <b>{i < current ? '✓' : i + 1}</b>
          {label}
        </li>
      ))}
    </ol>
  );
}
