import type {
  AdminExercise,
  AdminTestCase,
  CreateExerciseRequest,
  DryRunResult,
  ExerciseSeed,
  ExportScope,
  ImportReport,
  TestCaseInput,
  UpdateExerciseRequest,
} from "../types/adminExerciseTypes";
import type { ApiSuccessResponse } from "../types/commonTypes";
import api from "./api";
import { SUBMIT_TIMEOUT_MS } from "./practiceService";

export const adminExerciseService = {
  /** Drafts included. */
  async list(skillPublicId: string): Promise<AdminExercise[]> {
    const { data } = await api.get<ApiSuccessResponse<AdminExercise[]>>(
      "/admin/exercises",
      { params: { skillPublicId } },
    );
    return data.data;
  },

  /** With every test case, hidden ones too. */
  async get(publicId: string): Promise<AdminExercise> {
    const { data } = await api.get<ApiSuccessResponse<AdminExercise>>(
      `/admin/exercises/${publicId}`,
    );
    return data.data;
  },

  /** 400 publishing without a test case; 409 for a slug already taken. */
  async create(body: CreateExerciseRequest): Promise<AdminExercise> {
    const { data } = await api.post<ApiSuccessResponse<AdminExercise>>(
      "/admin/exercises",
      body,
    );
    return data.data;
  },

  async update(
    publicId: string,
    body: UpdateExerciseRequest,
  ): Promise<AdminExercise> {
    const { data } = await api.patch<ApiSuccessResponse<AdminExercise>>(
      `/admin/exercises/${publicId}`,
      body,
    );
    return data.data;
  },

  /** 409 once the exercise has submissions: unpublish it instead. */
  async remove(publicId: string): Promise<void> {
    await api.delete(`/admin/exercises/${publicId}`);
  },

  async addTestCase(
    publicId: string,
    body: TestCaseInput,
  ): Promise<AdminTestCase> {
    const { data } = await api.post<ApiSuccessResponse<AdminTestCase>>(
      `/admin/exercises/${publicId}/test-cases`,
      body,
    );
    return data.data;
  },

  /** 409 for the last test case of a published exercise. */
  async removeTestCase(publicId: string, testCaseId: number): Promise<void> {
    await api.delete(`/admin/exercises/${publicId}/test-cases/${testCaseId}`);
  },

  /**
   * Runs a sample solution against every test case, hidden ones included,
   * without saving a submission. Synchronous and can take ~30 s.
   */
  async dryRun(publicId: string, code: string): Promise<DryRunResult> {
    const { data } = await api.post<ApiSuccessResponse<DryRunResult>>(
      `/admin/exercises/${publicId}/dry-run`,
      { code },
      { timeout: SUBMIT_TIMEOUT_MS },
    );
    return data.data;
  },

  async exportSeeds(scope: ExportScope): Promise<ExerciseSeed[]> {
    const { data } = await api.get<ApiSuccessResponse<ExerciseSeed[]>>(
      "/admin/exercises/export",
      { params: scope },
    );
    return data.data;
  },

  /**
   * Validates the whole batch first: on any problem nothing is written and the
   * 400 carries `details.problems`. Upserts by slug and replaces the test
   * cases of an existing slug.
   */
  async importSeeds(
    exercises: ExerciseSeed[],
    dryRun: boolean,
  ): Promise<ImportReport> {
    const { data } = await api.post<ApiSuccessResponse<ImportReport>>(
      "/admin/exercises/import",
      { exercises },
      { params: { dryRun } },
    );
    return data.data;
  },
};
