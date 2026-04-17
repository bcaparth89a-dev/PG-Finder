import LoginPage from "../../components/LoginPage";

const OwnerLogin = () => {
  return (
    <LoginPage
      userType="owner"
      dashboardRoute="/owner-dashboard"
      registerRoute="/owner-register"
    />
  );
};

export default OwnerLogin;
