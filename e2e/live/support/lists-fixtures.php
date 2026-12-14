<?php

/*
 * Dados descartáveis do teste ao vivo das listas migradas (conta de teste; os registros são criados pela tela).
 *   E2E_ACTION=create | destroy, com E2E_RUN e E2E_PASSWORD.
 */

use App\Models\Classification;
use App\Models\DocumentCategory;
use App\Models\Lesson;
use App\Models\Quiz;
use App\Models\RefreshToken;
use App\Models\User;
use Database\Factories\UserFactory;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

$run = (string) getenv('E2E_RUN');

if (! preg_match('/^[a-z0-9]{6,20}$/', $run)) {
    throw new InvalidArgumentException('E2E_RUN inválido.');
}

$name = "E2E-{$run}";
$mail = "e2e.{$run}.";

if (getenv('E2E_ACTION') === 'create') {
    $user = UserFactory::new()->withLegacyProfile('COO', ['read', 'write', 'update', 'delete'])->create(['name' => "{$name} Equipe", 'email' => "{$mail}equipe@example.test", 'password' => Hash::make((string) getenv('E2E_PASSWORD'))]);
    foreach (['courses', 'assessments', 'documents', 'files', 'site', 'workflows', 'apprentices'] as $module) {
        foreach (['view', 'create', 'update', 'delete'] as $action) {
            DB::table('access_user_permissions')->insert([
                'user_id' => $user->id,
                'module_id' => DB::table('access_modules')->where('key', $module)->value('id'),
                'action_id' => DB::table('access_actions')->where('key', $action)->value('id'),
            ]);
        }
    }

    echo 'FIXTURE:'.json_encode(['email' => $user->email, 'name' => $name])."\n";

    return;
}

$users = User::query()->withTrashed()->where('email', 'like', "{$mail}%@example.test")->pluck('id');
$removed = [];
foreach (['classifications' => new Classification, 'categories' => new DocumentCategory, 'lessons' => new Lesson, 'quizzes' => new Quiz] as $key => $model) {
    $removed[$key] = DB::table($model->getTable())->where('name', 'like', "{$name}%")->delete();
}
DB::table('grid_entries')->whereIn('user_id', $users)->delete();
DB::table('user_preferences')->whereIn('user_id', $users)->delete();
DB::table('auth_refresh_tokens')->where('subject_type', RefreshToken::SUBJECT_USER)->whereIn('subject_id', $users)->delete();
DB::table('auth_user_state')->whereIn('user_id', $users)->delete();
DB::table('access_user_permissions')->whereIn('user_id', $users)->delete();
DB::table('user_permission')->whereIn('user', $users)->delete();
DB::table('user')->whereIn('id', $users)->delete();

echo 'FIXTURE:'.json_encode($removed + ['users' => $users->count()])."\n";
