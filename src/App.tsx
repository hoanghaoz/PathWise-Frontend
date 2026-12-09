import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import AppShell from "./components/layout/AppShell";
import GuestOnly from "./components/routing/GuestOnly";
import OnboardingOnly from "./components/routing/OnboardingOnly";
import RequireAuth from "./components/routing/RequireAuth";
import RequireProfile from "./components/routing/RequireProfile";
import AuthProvider from "./contexts/AuthProvider";
import LearningProfileProvider from "./contexts/LearningProfileProvider";
import ToastProvider from "./contexts/ToastProvider";
import ComingSoonPage from "./pages/ComingSoonPage";
import AdminGraphPage from "./pages/admin/AdminGraphPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import LandingPage from "./pages/landing/LandingPage";
import OnboardingPage from "./pages/onboarding/OnboardingPage";
import ProfilePage from "./pages/profile/ProfilePage";
import ProgressPreview from "./pages/previews/ProgressPreview";
import ResultPreview from "./pages/previews/ResultPreview";
import RoadmapPreview from "./pages/previews/RoadmapPreview";
import { ROUTES } from "./shared/routes";

const App = () => (
  <BrowserRouter>
    <ToastProvider>
      <AuthProvider>
        <LearningProfileProvider>
          <Routes>
            <Route path={ROUTES.landing} element={<LandingPage />} />

            {/* Login / register: a logged-in user is sent to the app */}
            <Route element={<GuestOnly />}>
              <Route path={ROUTES.login} element={<LoginPage />} />
              <Route path={ROUTES.register} element={<RegisterPage />} />
            </Route>
            <Route
              path={ROUTES.forgotPassword}
              element={<ForgotPasswordPage />}
            />
            <Route
              path={ROUTES.resetPassword}
              element={<ResetPasswordPage />}
            />

            {/* Learner app */}
            <Route element={<RequireAuth role="USER" />}>
              {/* No learning profile yet: fill it in first */}
              <Route element={<OnboardingOnly />}>
                <Route path={ROUTES.onboarding} element={<OnboardingPage />} />
              </Route>
              <Route element={<RequireProfile />}>
                <Route element={<AppShell />}>
                  <Route
                    path={ROUTES.roadmap}
                    element={
                      <ComingSoonPage
                        eyebrow="Lộ trình"
                        title="Lộ trình học"
                        icon="route"
                        emptyTitle="Lộ trình của bạn sẽ hiện ở đây"
                        text="Chúng tôi đang xây dựng phần này. Lộ trình theo tuần sẽ xuất hiện sau khi bạn làm quiz đầu vào và API học tập sẵn sàng."
                        preview={<RoadmapPreview />}
                      />
                    }
                  />
                  <Route
                    path={ROUTES.progress}
                    element={
                      <ComingSoonPage
                        eyebrow="Tiến độ"
                        title="Tiến độ học"
                        icon="chart"
                        emptyTitle="Tiến độ của bạn sẽ hiện ở đây"
                        text="Chúng tôi đang xây dựng phần này. Số chặng đã qua và trạng thái đúng hạn sẽ xuất hiện khi bạn có lộ trình."
                        preview={<ProgressPreview />}
                      />
                    }
                  />
                  <Route
                    path={ROUTES.result}
                    element={
                      <ComingSoonPage
                        eyebrow="Đánh giá đầu vào"
                        title="Kết quả đánh giá"
                        icon="graph"
                        emptyTitle="Kết quả của bạn sẽ hiện ở đây"
                        text="Chúng tôi đang xây dựng phần này. Skill graph tô màu kỹ năng đã nắm, nắm một phần và chưa nắm sẽ xuất hiện sau quiz đầu vào."
                        preview={<ResultPreview />}
                      />
                    }
                  />
                  <Route path={ROUTES.profile} element={<ProfilePage />} />
                </Route>
              </Route>
            </Route>

            {/* Admin app */}
            <Route element={<RequireAuth role="ADMIN" />}>
              <Route element={<AppShell />}>
                <Route
                  path={ROUTES.adminDirections}
                  element={
                    <ComingSoonPage
                      wide
                      eyebrow="Quản trị"
                      title="Hướng học"
                      icon="compass"
                      text="Danh sách hướng học, mức độ hoàn thiện và người review sẽ được quản lý ở đây."
                    />
                  }
                />
                <Route path={ROUTES.adminGraph} element={<AdminGraphPage />} />
                <Route
                  path={ROUTES.adminContent}
                  element={
                    <ComingSoonPage
                      wide
                      eyebrow="Quản trị"
                      title="Tài liệu & câu hỏi"
                      icon="layers"
                      text="Quản lý bộ ba tài liệu và ba câu hỏi của mỗi kỹ năng, kèm import CSV."
                    />
                  }
                />
                <Route
                  path={ROUTES.adminStats}
                  element={
                    <ComingSoonPage
                      wide
                      eyebrow="Quản trị"
                      title="Thống kê"
                      icon="chart"
                      text="Số người dùng, số lộ trình đã sinh, hướng học phổ biến và kỹ năng hay bị bỏ dở."
                    />
                  }
                />
              </Route>
            </Route>

            <Route
              path="*"
              element={<Navigate to={ROUTES.landing} replace />}
            />
          </Routes>
        </LearningProfileProvider>
      </AuthProvider>
    </ToastProvider>
  </BrowserRouter>
);

export default App;
