import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

import { SkeletonRows } from "./components/Skeleton";
import AppShell from "./components/layout/AppShell";
import GuestOnly from "./components/routing/GuestOnly";
import OnboardingOnly from "./components/routing/OnboardingOnly";
import RequireAuth from "./components/routing/RequireAuth";
import RequireProfile from "./components/routing/RequireProfile";
import AuthProvider from "./contexts/AuthProvider";
import LearningProfileProvider from "./contexts/LearningProfileProvider";
import ToastProvider from "./contexts/ToastProvider";
import AssessmentPage from "./pages/assessment/AssessmentPage";
import AssessmentResultPage from "./pages/assessment/AssessmentResultPage";
import AdminContentPage from "./pages/admin/AdminContentPage";
import AdminDirectionsPage from "./pages/admin/AdminDirectionsPage";
import AdminGraphPage from "./pages/admin/AdminGraphPage";
import AdminStatisticsPage from "./pages/admin/AdminStatisticsPage";
import AdminQuestionsPage from "./pages/admin/AdminQuestionsPage";
import AdminSkillsPage from "./pages/admin/AdminSkillsPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import LoginPage from "./pages/auth/LoginPage";
import RegisterPage from "./pages/auth/RegisterPage";
import ResetPasswordPage from "./pages/auth/ResetPasswordPage";
import VerifyEmailPage from "./pages/auth/VerifyEmailPage";
import LandingPage from "./pages/landing/LandingPage";
import OnboardingPage from "./pages/onboarding/OnboardingPage";
import ProfilePage from "./pages/profile/ProfilePage";
import ProgressPage from "./pages/progress/ProgressPage";
import RoadmapHistoryDetailPage from "./pages/roadmap/RoadmapHistoryDetailPage";
import RoadmapHistoryPage from "./pages/roadmap/RoadmapHistoryPage";
import RoadmapPage from "./pages/roadmap/RoadmapPage";
import { ROUTES } from "./shared/routes";

// Loaded on demand: it brings the code editor and the Markdown renderer.
const PracticePage = lazy(() => import("./pages/practice/PracticePage"));
const AdminExercisesPage = lazy(
  () => import("./pages/admin/AdminExercisesPage"),
);
const AdminCommunityPage = lazy(
  () => import("./pages/admin/AdminCommunityPage"),
);
const CommunityHomePage = lazy(
  () => import("./pages/community/CommunityHomePage"),
);
const CommunitySkillPage = lazy(
  () => import("./pages/community/CommunitySkillPage"),
);
const QuestionDetailPage = lazy(
  () => import("./pages/community/QuestionDetailPage"),
);

const App = () => (
  <BrowserRouter>
    <ToastProvider>
      <AuthProvider>
        <LearningProfileProvider>
          <Routes>
            <Route path={ROUTES.landing} element={<LandingPage />} />

            {/* Login / register / verify email: a logged-in user is sent to the app */}
            <Route element={<GuestOnly />}>
              <Route path={ROUTES.login} element={<LoginPage />} />
              <Route path={ROUTES.register} element={<RegisterPage />} />
              <Route path={ROUTES.verifyEmail} element={<VerifyEmailPage />} />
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
                {/* Focused layout: no top nav while answering */}
                <Route path={ROUTES.assessment} element={<AssessmentPage />} />
                <Route element={<AppShell />}>
                  <Route path={ROUTES.roadmap} element={<RoadmapPage />} />
                  <Route
                    path={ROUTES.roadmapHistory}
                    element={<RoadmapHistoryPage />}
                  />
                  <Route
                    path={ROUTES.roadmapHistoryDetail}
                    element={<RoadmapHistoryDetailPage />}
                  />
                  <Route path={ROUTES.progress} element={<ProgressPage />} />
                  <Route
                    path={ROUTES.practice}
                    element={
                      <Suspense
                        fallback={
                          <div className="page page-wide">
                            <SkeletonRows
                              rows={4}
                              label="Đang tải trang luyện tập"
                            />
                          </div>
                        }
                      >
                        <PracticePage />
                      </Suspense>
                    }
                  />
                  <Route
                    path={ROUTES.community}
                    element={
                      <Suspense
                        fallback={
                          <div className="page page-wide">
                            <SkeletonRows rows={4} label="Đang tải hỏi đáp" />
                          </div>
                        }
                      >
                        <CommunityHomePage />
                      </Suspense>
                    }
                  />
                  <Route
                    path={ROUTES.communitySkill}
                    element={
                      <Suspense
                        fallback={
                          <div className="page page-wide">
                            <SkeletonRows rows={4} label="Đang tải hỏi đáp" />
                          </div>
                        }
                      >
                        <CommunitySkillPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path={ROUTES.communityQuestion}
                    element={
                      <Suspense
                        fallback={
                          <div className="page page-wide">
                            <SkeletonRows rows={4} label="Đang tải câu hỏi" />
                          </div>
                        }
                      >
                        <QuestionDetailPage />
                      </Suspense>
                    }
                  />
                  <Route
                    path={ROUTES.result}
                    element={<AssessmentResultPage />}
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
                  element={<AdminDirectionsPage />}
                />
                <Route
                  path={ROUTES.adminSkills}
                  element={<AdminSkillsPage />}
                />
                <Route path={ROUTES.adminGraph} element={<AdminGraphPage />} />
                <Route
                  path={ROUTES.adminContent}
                  element={<AdminContentPage />}
                />
                <Route
                  path={ROUTES.adminStats}
                  element={<AdminStatisticsPage />}
                />
                <Route
                  path={ROUTES.adminExercises}
                  element={
                    <Suspense
                      fallback={
                        <div className="page page-wide">
                          <SkeletonRows rows={4} label="Đang tải bài tập" />
                        </div>
                      }
                    >
                      <AdminExercisesPage />
                    </Suspense>
                  }
                />
                <Route
                  path={ROUTES.adminQuestions}
                  element={<AdminQuestionsPage />}
                />
                <Route
                  path={ROUTES.adminCommunity}
                  element={
                    <Suspense
                      fallback={
                        <div className="page page-wide">
                          <SkeletonRows rows={4} label="Đang tải hỏi đáp" />
                        </div>
                      }
                    >
                      <AdminCommunityPage />
                    </Suspense>
                  }
                />
                <Route path={ROUTES.adminUsers} element={<AdminUsersPage />} />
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
