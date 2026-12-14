<?php

/*
 * Dados descartáveis do teste ao vivo dos relatórios de personalidade, no banco de homologação.
 * Roda por `php artisan tinker <este arquivo>`, na pasta da API.
 *   E2E_ACTION=create  conta de teste (senha em E2E_PASSWORD), um processo com um Big Five e um MBTI próprios e seis
 *                      candidatos com resultado
 *   E2E_ACTION=destroy apaga tudo que tem a marca desta rodada (E2E_RUN)
 */

use App\Models\Applicant;
use App\Models\RefreshToken;
use App\Models\SelectionProcess;
use App\Support\PublicIds;
use App\Services\Personality\PersonalityScoring;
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
    $user = UserFactory::new()->withLegacyProfile('COO', ['read', 'write', 'update', 'delete', 'approve'])->create([
        'name' => "{$name} Equipe", 'email' => "{$mail}equipe@example.test", 'password' => Hash::make((string) getenv('E2E_PASSWORD')),
    ]);
    DB::table('access_user_permissions')->insert([
        'user_id' => $user->id,
        'module_id' => DB::table('access_modules')->where('key', 'selection-processes')->value('id'),
        'action_id' => DB::table('access_actions')->where('key', 'view')->value('id'),
    ]);
    $process = SelectionProcess::factory()->create(['name' => "{$name} Relatórios"]);
    $step = DB::table('admission_step')->insertGetId(['name' => "{$name} Testes"]);
    DB::table('selection_admission_steps')->insert(['selection_process' => $process->id, 'admission_process' => $process->admissionProcess, 'step' => $step, 'orderStep' => 1]);

    // Cópias dos testes reais: as mesmas perguntas, sem mexer neles.
    $tests = [];
    foreach (['BigFive' => 2, 'MBTI' => 8] as $type => $original) {
        $uuid = (string) Str::uuid();
        $id = DB::table('personality_tests')->insertGetId(['uuid' => $uuid, 'title' => "{$name} {$type}", 'type' => $type, 'activated' => 1, 'published' => 0]);
        foreach (DB::table('personality_tests_questions')->where('test', $original)->orderBy('order')->get() as $link) {
            DB::table('personality_tests_questions')->insert(['test' => $id, 'question' => $link->question, 'order' => $link->order]);
        }
        DB::table('selection_process_personality_test')->insert(['uuid' => (string) Str::uuid(), 'test' => $id, 'selectionProcess' => $process->id, 'step' => $step, 'createdAt' => now()]);
        $tests[$type] = $id;
    }

    // O Big Five desta rodada conta como "versão antiga", para a tela mostrar o aviso.
    DB::table('personality_test_revisions')->insert(['test' => $tests['BigFive'], 'replaced_by' => $tests['MBTI']]);

    $people = [];
    // Notas marcadas em ciclo por candidato, para os perfis saírem diferentes uns dos outros.
    foreach (['ANA' => [5, 4, 4, 5, 3], 'BRUNO' => [2, 1, 3, 2, 2], 'CARLA' => [4, 4, 5, 3, 5], 'DIEGO' => [3, 3, 2, 4, 3], 'ELISA' => [5, 5, 4, 4, 5], 'FABIO' => [1, 3, 2, 2, 4]] as $first => $pattern) {
        $applicant = Applicant::factory()->create(['name' => "{$name} {$first}", 'email' => $mail.strtolower($first).'@example.test']);
        $number = strtoupper("E2E{$run}".substr($first, 0, 2));
        DB::table('enrollment')->insert(['applicant' => $applicant->id, 'selection_process' => $process->id, 'enroll' => $number, 'gender' => 'F', 'birthdate' => '2008-03-10', 'createdAt' => now()]);

        foreach ($tests as $type => $test) {
            $answers = collect();
            $questions = DB::table('personality_tests_questions')->where('test', $test)->orderBy('order')->pluck('question');
            foreach ($questions as $index => $question) {
                $score = $pattern[($index + ($type === 'MBTI' ? 2 : 0)) % count($pattern)];
                $alternative = DB::table('personality_questions_alternatives')->where(['question' => $question, 'score' => $score])->whereNull('deletedAt')->first(['id', 'trait', 'score']);
                if ($alternative === null) {
                    continue;
                }
                DB::table('personality_answers')->insert(['test' => $test, 'question' => $question, 'alternative' => $alternative->id, 'applicant' => $applicant->id, 'trait' => $alternative->trait, 'score' => $alternative->score, 'createdAt' => now()]);
                $answers->push($alternative);
            }
            $result = app(PersonalityScoring::class)->calculate($type, $answers);
            DB::table('personality_results')->insert(['test' => $test, 'applicant' => $applicant->id, 'status' => 'completed', 'result' => json_encode($result), 'createdAt' => now(), 'updatedAt' => now()]);
        }
        $people[] = ['name' => "{$name} {$first}", 'number' => $number];
    }

    echo 'FIXTURE:'.json_encode(['email' => $user->email, 'process' => app(PublicIds::class)->uuidFor('selection-process', $process->id), 'processName' => $process->name, 'people' => $people])."\n";

    return;
}

$removed = DB::transaction(function () use ($name, $mail): array {
    $processes = DB::table('selection_process')->where('name', 'like', "{$name}%")->pluck('id');
    $admissions = DB::table('selection_process')->whereIn('id', $processes)->pluck('admissionProcess');
    $applicants = DB::table('applicant')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
    $users = DB::table('user')->where('email', 'like', "{$mail}%@example.test")->pluck('id');
    $tests = DB::table('personality_tests')->where('title', 'like', "{$name} %")->pluck('id');

    DB::table('personality_test_revisions')->whereIn('test', $tests)->delete();
    DB::table('personality_answers')->whereIn('applicant', $applicants)->delete();
    DB::table('personality_results')->whereIn('applicant', $applicants)->delete();
    DB::table('selection_process_personality_test')->whereIn('selectionProcess', $processes)->delete();
    DB::table('personality_tests_questions')->whereIn('test', $tests)->delete();
    DB::table('personality_tests')->whereIn('id', $tests)->delete();
    DB::table('enrollment')->whereIn('selection_process', $processes)->delete();
    DB::table('selection_admission_steps')->whereIn('selection_process', $processes)->delete();
    DB::table('admission_step')->where('name', 'like', "{$name} %")->delete();
    DB::table('selection_process')->whereIn('id', $processes)->delete();
    DB::table('admission_process_step')->whereIn('admission_process', $admissions)->delete();
    DB::table('admission_process')->whereIn('id', $admissions)->delete();
    DB::table('applicant')->whereIn('id', $applicants)->delete();
    DB::table('grid_entries')->whereIn('user_id', $users)->delete();
    DB::table('user_preferences')->whereIn('user_id', $users)->delete();
    DB::table('auth_refresh_tokens')->where('subject_type', RefreshToken::SUBJECT_USER)->whereIn('subject_id', $users)->delete();
    DB::table('auth_user_state')->whereIn('user_id', $users)->delete();
    DB::table('access_user_permissions')->whereIn('user_id', $users)->delete();
    DB::table('user_permission')->whereIn('user', $users)->delete();
    DB::table('user')->whereIn('id', $users)->delete();

    return ['processes' => $processes->count(), 'tests' => $tests->count(), 'applicants' => $applicants->count(), 'users' => $users->count()];
});

echo 'FIXTURE:'.json_encode($removed)."\n";
