import LoginPage from "../../components/LoginPage";

const AdminLogin = () => {
  return (
    <LoginPage
      userType="admin"
      dashboardRoute="/admin-dashboard"
      registerRoute="/admin-register"
    />
  );
};

export default AdminLogin;
