import LoginPage from "../../components/LoginPage";

const TenantLogin = () => {
  return (
    <LoginPage
      userType="tenant"
      dashboardRoute="/tenant-dashboard"
      registerRoute="/tenant-register"
    />
  );
};

export default TenantLogin;
