import React from "react";

// Menangkap kesalahan tampilan agar layar putih tidak muncul.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error("Kesalahan tampilan:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="boot maintenance" role="alert">
          <h1>Terjadi Kesalahan</h1>
          <p>{this.state.error.message || "Aplikasi mengalami kesalahan."}</p>
          <button className="btn" type="button" onClick={() => window.location.reload()}>
            Muat Ulang
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
