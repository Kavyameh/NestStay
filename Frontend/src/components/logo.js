
function Logo() {
  return (
    <div className="logo-container">
      <div className="logo-icon">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M3 10.5L12 3L21 10.5V20C21 20.55 20.55 21 20 21H4C3.45 21 3 20.55 3 20V10.5Z"
            stroke="white"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M9 21V14H15V21"
            stroke="#F4B49F"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div className="logo-text-wrapper">
        <h1 className="logo-text">NestStay</h1>
        <span className="logo-tagline">STAY COMFORTABLY</span>
      </div>
    </div>
  );
}

export default Logo;
