import bg from '../assets/Background_login.png';

export default function AuthLayout({ children }) {
  return (
    <div className="relative min-h-screen w-full">
      
      {/* Fixed Background — always behind everything */}
      <div
        className="fixed inset-0 -z-10"
        style={{
          backgroundImage: `url(${bg})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat'
        }}
      />

      {/* Pass-through — each page controls its own layout */}
      {children}

    </div>
  );
}
