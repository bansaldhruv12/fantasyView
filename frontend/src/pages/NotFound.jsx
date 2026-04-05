import { useNavigate } from 'react-router-dom';

function NotFound() {
  const navigate = useNavigate();

  return (
    <div className="bg-ipl-navy min-h-screen flex flex-col items-center justify-center text-center px-4">
      <p className="text-8xl font-bold text-ipl-border">404</p>
      <h1 className="text-2xl font-bold text-white mt-4">Page not found</h1>
      <p className="text-gray-400 text-sm mt-2 mb-8">The page you're looking for doesn't exist.</p>
      <div className="flex gap-3 justify-center">
        <button
          onClick={() => navigate('/')}
          className="bg-ipl-gold text-black font-bold px-6 py-3 rounded-xl hover:bg-ipl-gold-light transition"
        >
          ← Go Home
        </button>
        <button
          onClick={() => navigate(-1)}
          className="bg-ipl-elevated border border-ipl-border text-white px-6 py-3 rounded-xl hover:border-ipl-gold transition"
        >
          ← Go Back
        </button>
      </div>
    </div>
  );
}

export default NotFound;
