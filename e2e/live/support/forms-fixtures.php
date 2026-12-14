<?php

/*
 * Dados descartáveis do teste ao vivo dos formulários, no banco de homologação.
 * Roda por `php artisan tinker <este arquivo>`, na pasta da API.
 *   E2E_ACTION=create  conta de teste (senha em E2E_PASSWORD) e um aprendiz
 *   E2E_ACTION=answer  o aprendiz responde e envia o formulário desta rodada
 *   E2E_ACTION=destroy apaga tudo que tem a marca desta rodada (E2E_RUN)
 */

use App\Models\Apprentice;
use App\Models\RefreshToken;
use App\Services\Forms\FormResponses;
use Database\Factories\UserFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

$run = (string) getenv('E2E_RUN');

if (! preg_match('/^[a-z0-9]{6,20}$/', $run)) {
    throw new InvalidArgumentException('E2E_RUN inválido.');
}

$name = "E2E-{$run}";
$mail = "e2e.{$run}.";
$person = fn () => DB::table('apprentice')->where('name', "{$name} APRENDIZ")->value('id');
$templates = fn () => DB::table('form_template')->where('name', 'like', "{$name}%")->pluck('id');

if (getenv('E2E_ACTION') === 'create') {
    $user = UserFactory::new()->withLegacyProfile('COO', ['read', 'write', 'update', 'delete', 'approve'])->create([
        'name' => "{$name} Equipe", 'email' => "{$mail}equipe@example.test", 'password' => Hash::make((string) getenv('E2E_PASSWORD')),
    ]);
    foreach (['documents' => ['view', 'create', 'update'], 'apprentices' => ['view'], 'classes' => ['view']] as $module => $actions) {
        foreach ($actions as $action) {
            DB::table('access_user_permissions')->insert([
                'user_id' => $user->id,
                'module_id' => DB::table('access_modules')->where('key', $module)->value('id'),
                'action_id' => DB::table('access_actions')->where('key', $action)->value('id'),
            ]);
        }
    }
    Apprentice::factory()->create(['name' => "{$name} APRENDIZ"]);
    echo 'FIXTURE:'.json_encode(['email' => $user->email, 'form' => "{$name} Pesquisa", 'apprentice' => "{$name} APRENDIZ"])."\n";
} elseif (getenv('E2E_ACTION') === 'answer') {
    $assignment = DB::table('form_assignment')->whereIn('template', $templates())->where('apprentice', $person())->value('id');
    $done = app(FormResponses::class)->answer((int) $person(), (int) $assignment, ['como_foi' => "Foi ótimo.\nAprendi muito.", 'nota' => 9, 'turno' => 'Manhã'], true);
    echo 'FIXTURE:'.json_encode(['status' => $done['status']])."\n";
} else {
    $ids = $templates();
    $assignments = DB::table('form_assignment')->whereIn('template', $ids)->pluck('id');
    DB::table('form_attachment')->whereIn('submission', DB::table('form_submission')->whereIn('assignment', $assignments)->pluck('id'))->delete();
    DB::table('form_submission')->whereIn('assignment', $assignments)->delete();
    DB::table('form_assignment')->whereIn('id', $assignments)->delete();
    DB::table('form_template_version')->whereIn('template', $ids)->delete();
    DB::table('form_template')->whereIn('id', $ids)->delete();
    DB::table('apprentice')->where('name', "{$name} APRENDIZ")->delete();
    $users = DB::table('user')->where('email', 'like', "{$mail}%")->pluck('id');
    DB::table('grid_entries')->whereIn('user_id', $users)->delete();
    DB::table('user_preferences')->whereIn('user_id', $users)->delete();
    DB::table('auth_refresh_tokens')->where('subject_type', RefreshToken::SUBJECT_USER)->whereIn('subject_id', $users)->delete();
    DB::table('auth_user_state')->whereIn('user_id', $users)->delete();
    DB::table('access_user_permissions')->whereIn('user_id', $users)->delete();
    DB::table('user_permission')->whereIn('user', $users)->delete();
    DB::table('user')->whereIn('id', $users)->delete();
    echo 'FIXTURE:'.json_encode(['forms' => $ids->count(), 'users' => $users->count()])."\n";
}
