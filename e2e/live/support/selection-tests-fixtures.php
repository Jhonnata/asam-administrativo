<?php

/*
 * Dados descartáveis do teste ao vivo do selo "Teste" nos inscritos, no banco de homologação.
 * Roda por `php artisan tinker <este arquivo>`, na pasta da API.
 *   E2E_ACTION=create   conta de teste (senha em E2E_PASSWORD), processo, inscrito e um teste de conhecimento respondido
 *   E2E_ACTION=destroy  apaga tudo que tem a marca desta rodada (E2E_RUN)
 * O teste e as questões já existentes só são lidos; as ligações, respostas e a inscrição são novas.
 */

use App\Models\AdmissionStep;
use App\Models\Applicant;
use App\Models\RefreshToken;
use App\Models\SelectionProcess;
use App\Services\Admission\SubscriptionService;
use App\Services\Knowledge\KnowledgeScore;
use App\Support\PublicIds;
use Database\Factories\UserFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

$run = (string) getenv('E2E_RUN');

if (! preg_match('/^[a-z0-9]{6,20}$/', $run)) {
    throw new InvalidArgumentException('E2E_RUN inválido.');
}

$name = "E2E-{$run}";
$mail = "e2e.{$run}.";

if (getenv('E2E_ACTION') === 'create') {
    config(['mail.default' => 'log', 'queue.default' => 'sync']);
    $user = UserFactory::new()->withLegacyProfile('COO', ['read', 'write', 'update'])->create(['name' => "{$name} Equipe", 'email' => "{$mail}equipe@example.test", 'password' => Hash::make((string) getenv('E2E_PASSWORD'))]);
    foreach (['selection-processes' => ['view'], 'assessments' => ['view'], 'personality-tests' => ['view']] as $module => $actions) {
        foreach ($actions as $action) {
            DB::table('access_user_permissions')->insert([
                'user_id' => $user->id,
                'module_id' => DB::table('access_modules')->where('key', $module)->value('id'),
                'action_id' => DB::table('access_actions')->where('key', $action)->value('id'),
            ]);
        }
    }
    $process = SelectionProcess::factory()->create(['name' => "{$name} Triagem", 'private' => true]);
    $step = AdmissionStep::factory()->create(['name' => "{$name} Conversa"]);
    DB::table('selection_admission_steps')->insert(['admission_process' => $process->admissionProcess, 'selection_process' => $process->id, 'step' => $step->id, 'orderStep' => 1]);
    $applicant = Applicant::factory()->create(['name' => "{$name} CANDIDATA", 'email' => "{$mail}candidata@example.test"]);
    DB::table('applicant')->where('id', $applicant->id)->update(['birthdate' => '2008-03-10']);
    $applicant = $applicant->fresh();
    app(SubscriptionService::class)->enrol($process->id, $applicant, $user, true, true);

    // Um teste de conhecimento que já tem questão aberta.
    $test = (int) DB::table('knowledge_test_question as k')->join('question as q', 'q.id', '=', 'k.question')
        ->join('knowledge_test as t', 't.id', '=', 'k.knowledge')->whereNull('k.deletedAt')->whereNull('t.deletedAt')->where('q.multipleChoice', 0)->value('k.knowledge');
    $link = (string) Str::uuid();
    DB::table('selection_process_knowledge_test')->insert(['uuid' => $link, 'knowledge' => $test, 'selectionProcess' => $process->id, 'step' => $step->id, 'activated' => 1, 'createdBy' => $user->id, 'createdAt' => now(), 'updatedAt' => now()]);
    DB::table('applicant_knowledge_test')->insert(['uuid' => (string) Str::uuid(), 'knowledge' => $link, 'applicant' => $applicant->id, 'performedAt' => now(), 'finished' => 1, 'finishedAt' => now(), 'score' => 0, 'createdAt' => now()]);

    $text = "Primeira linha da resposta aberta {$run}.\nSegunda linha, com um texto comprido para conferir a quebra dentro do painel lateral.";
    $count = 0;
    $total = 0;
    foreach (app(KnowledgeScore::class)->questions($test) as $id => $question) {
        $row = ['uuid' => (string) Str::uuid(), 'knowledge' => $link, 'applicant' => $applicant->id, 'question' => $id, 'createdAt' => now()];
        $alternative = $question->multipleChoice ? DB::table('question_alternatives')->where('question', $id)->whereNull('deletedAt')->orderByDesc('isCorrect')->value('id') : null;
        DB::table('knowledge_test_question_answer')->insert($question->multipleChoice ? [...$row, 'alternative' => $alternative] : [...$row, 'answer' => $text, 'score' => (float) $question->score]);
        DB::table('applicant_knowledge_test_question')->insert(['uuid' => (string) Str::uuid(), 'knowledge' => $link, 'applicant' => $applicant->id, 'question' => $id, 'finished' => 1, 'performedAt' => now(), 'createdAt' => now()]);
        $total += (float) $question->score;
        $count++;
    }

    echo 'FIXTURE:'.json_encode(['email' => $user->email, 'process' => app(PublicIds::class)->uuidFor('selection-process', $process->id), 'candidate' => $applicant->name, 'questions' => $count, 'score' => $total, 'text' => $text])."\n";

    return;
}

$processes = DB::table('selection_process')->where('name', 'like', "{$name}%")->pluck('id');
$applicants = DB::table('applicant')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
$users = DB::table('user')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
$numbers = DB::table('enrollment')->whereIn('selection_process', $processes)->pluck('enroll');
$admissions = DB::table('selection_process')->whereIn('id', $processes)->pluck('admissionProcess');
DB::table('knowledge_test_question_answer')->whereIn('applicant', $applicants)->delete();
DB::table('applicant_knowledge_test_question')->whereIn('applicant', $applicants)->delete();
DB::table('applicant_knowledge_test')->whereIn('applicant', $applicants)->delete();
DB::table('selection_process_knowledge_test')->whereIn('selectionProcess', $processes)->delete();
DB::table('enrollment_step')->whereIn('enroll', $numbers)->delete();
DB::table('enrollment')->whereIn('enroll', $numbers)->delete();
DB::table('selection_admission_steps')->whereIn('selection_process', $processes)->delete();
DB::table('selection_process')->whereIn('id', $processes)->delete();
DB::table('admission_process')->whereIn('id', $admissions)->delete();
DB::table('admission_step')->where('name', 'like', "{$name}%")->delete();
DB::table('applicant')->whereIn('id', $applicants)->delete();
DB::table('grid_entries')->whereIn('user_id', $users)->delete();
DB::table('user_preferences')->whereIn('user_id', $users)->delete();
DB::table('auth_refresh_tokens')->where('subject_type', RefreshToken::SUBJECT_USER)->whereIn('subject_id', $users)->delete();
DB::table('auth_user_state')->whereIn('user_id', $users)->delete();
DB::table('access_user_permissions')->whereIn('user_id', $users)->delete();
DB::table('user_permission')->whereIn('user', $users)->delete();
DB::table('user')->whereIn('id', $users)->delete();

echo 'FIXTURE:'.json_encode(['processes' => $processes->count(), 'applicants' => $applicants->count(), 'users' => $users->count()])."\n";
