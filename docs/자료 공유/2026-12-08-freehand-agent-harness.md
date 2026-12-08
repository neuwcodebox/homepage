# FreeHand: 모델의 자율성을 극대화한 AI Agent Harness

AI 에이전트의 성능은 모델뿐만 아니라 모델을 실행하는 **하네스(Harness)**의 설계에도 영향을 받는다.

Codex, Claude Code와 같은 에이전트 하네스는 시스템 프롬프트, 전용 도구, 작업 지침, 컨텍스트 압축 등의 기능을 제공한다.

Microsoft Research의 FreeHand는 이와 다른 접근 방식을 취한다. 모델에게 최소한의 실행 환경만 제공하고, 문제 해결 전략부터 도구 활용과 컨텍스트 관리까지 모델이 직접 결정하도록 한다.

연구진의 실험에서는 이러한 구조가 최상위 모델을 사용할 때 기존 하네스보다 높은 성능과 낮은 비용을 기록했다.

- [GitHub](https://github.com/microsoft/FreeHand)
- [공식 웹사이트](https://microsoft.github.io/FreeHand/)
- 논문: [Freehand: The Bitter Lesson Comes to Agent Harnesses](https://arxiv.org/abs/2612.02442)
- 라이선스: MIT

---

## 1. FreeHand의 등장 배경

2019년 Richard Sutton은 [The Bitter Lesson](http://www.incompleteideas.net/IncIdeas/BitterLesson.html)이라는 글을 통해 AI 연구에서 인간의 지식을 직접 반영한 방법보다 계산 능력의 발전을 활용하는 범용적인 방법이 장기적으로 더 큰 성과를 거두었다고 설명했다.

FreeHand는 이러한 관점을 에이전트 하네스에 적용한 프로젝트이다.

기존 하네스는 모델의 부족한 능력을 보완하기 위해 여러 의사결정을 대신 수행한다.

- 작업 수행 절차 및 행동 지침 제공
- 목적별 전용 도구 제공
- 명령 실행 시간 및 상태 확인 방식 결정
- 일정한 임계치에 도달하면 컨텍스트 자동 압축

이러한 기능은 모델의 능력이 부족할 때 도움이 되지만, 충분히 강력한 모델에서는 오히려 제약으로 작용할 수 있다는 것이 FreeHand 연구의 가설이다.

FreeHand는 세 가지 영역의 의사결정을 모델에 위임한다.

| 영역 | 모델이 결정하는 사항 |
|---|---|
| Strategy | 작업을 어떤 전략으로 수행할 것인가 |
| Execution | 어떤 실행 방법과 도구를 사용할 것인가 |
| Memory | 어떤 정보를 기억하고 제거할 것인가 |

2026년 12월 1일 공개된 연구 논문은 이러한 접근 방식의 효과를 기존 하네스와 비교하여 분석한다.

---

## 2. 기존 하네스와의 차이

| 구분 | 일반적인 하네스 | FreeHand |
|---|---|---|
| 시스템 프롬프트 | 상세한 행동 및 작업 지침 | 약 200단어의 실행 환경 설명 |
| 기본 도구 | 목적별 전용 도구 | Bash |
| 작업 전략 | 사전 정의된 지침 활용 | 모델이 결정 |
| 명령 실행 시간 | 하네스의 정책에 따라 관리 | 모델이 호출마다 설정 |
| 컨텍스트 관리 | 임계치 기반 자동 압축 | 모델이 직접 편집 |
| 상태 관리 | 하네스 중심 | 모델에게 상태 정보 제공 |

FreeHand가 기본적으로 모델에게 제공하는 것은 다음과 같다.

- 짧은 시스템 프롬프트
- Bash 도구 하나
- 수정 가능한 컨텍스트 파일
- 컨텍스트 크기, 토큰, 비용, 경과 시간에 대한 상태 정보

연구 환경에서 초기 시스템 프롬프트와 도구 정의는 약 350토큰 규모이다.

중요한 것은 하네스 자체의 기능을 모두 제거한 것이 아니라, **모델의 문제 해결 방식을 사전에 결정하는 기능을 최소화했다는 점**이다.

---

## 3. 핵심 아키텍처

FreeHand의 핵심 런타임은 Python으로 구현되어 있으며, Python 표준 라이브러리만으로 동작한다.

```mermaid
flowchart TD
    A["CLI / Web / Desktop / ACP"] --> B["Agent Runtime"]
    B --> C["LLM Provider"]
    C --> D["GPT / Claude / Gemini"]
    B --> E["Bash Executor"]
    B <--> F["transcript.json"]
    E --> G["File System"]
    E --> H["System Commands"]
    E --> I["MCP / Skills"]
    E <--> F
```

### 3.1. Agent Loop

에이전트의 실행 루프는 다음과 같이 단순화할 수 있다.

```python
while True:
    check_budget()
    reload_edited_context()
    append_pending_user_messages()

    response = call_model()
    update_usage(response)

    if not response.tool_calls:
        return response.text

    for call in response.tool_calls:
        result = execute_bash(call)
        append_tool_result(result)

    reload_edited_context()
    append_status_meter()
    save_session()
```

실제 구현에는 API 재시도, 실행 취소, 오류 복구, 세션 관리 등의 기능이 추가되어 있다.

별도의 플래너나 감독 에이전트는 기본적으로 제공하지 않는다. 작업 계획 수립, 실행, 검증은 모델이 필요에 따라 수행한다.

### 3.2. 시스템 프롬프트

FreeHand의 [시스템 프롬프트](https://github.com/microsoft/FreeHand/blob/main/src/freehand/prompt.md)는 약 200단어로 구성된다.

주요 내용은 다음과 같다.

- 모델 호출과 도구 실행이 반복되는 런타임 구조 설명
- Bash 도구 제공
- 컨텍스트 파일의 위치와 편집 방법 설명
- 매 턴 제공되는 상태 정보 설명
- 도구를 호출하지 않고 응답하면 작업이 종료된다는 규칙

특정 작업 절차나 도구 사용 전략은 지시하지 않는다.

### 3.3. Runtime Meter

FreeHand는 매 턴 모델에게 현재 실행 상태를 전달한다.

실제 상태 메시지 형식은 다음과 같다. 수치는 예시이다.

```text
[harness] turn 42 | context 87,500 / 400,000 tokens |
total in 1,240,000 (cached 980,000) out 34,000 |
$3.12 | 8.2 min elapsed
```

| 항목 | 의미 |
|---|---|
| Turn | 현재 추론 반복 횟수 |
| Context | 현재 컨텍스트 크기 및 최대 한도 |
| Total in/out | 누적 입출력 토큰 |
| Cached | 캐시된 입력 토큰 |
| Cost | 누적 API 비용 |
| Elapsed | 경과 시간 |

하네스가 특정 행동을 지시하는 대신, 모델이 스스로 판단할 수 있는 정보를 제공하는 방식이다.

---

## 4. Bash 하나로 모든 작업 수행

### 4.1. Bash Tool

FreeHand는 모델에게 Bash 도구 하나만 제공한다.

도구의 입력 스키마를 TypeScript로 표현하면 다음과 같다.

```typescript
interface BashTool {
  command: string;
  timeout_s?: number;
  description: string;
}
```

파일 조회, 코드 수정, 검색, 테스트, 프로세스 관리 등의 작업은 모두 Bash를 통해 수행한다.

| 항목 | 구현 |
|---|---|
| 명령 실행 | `subprocess.Popen()` |
| 셸 | `bash -lc` |
| 기본 타임아웃 | 120초 |
| 타임아웃 설정 범위 | 1초~24시간 |
| 실행 결과 | stdout, stderr, 종료 코드 |
| 출력 길이 제한 | 기본 40,000자 |
| 실행 취소 | 프로세스 그룹 종료 |

출력이 제한을 초과하면 중간 부분을 생략하고 원본 로그 파일의 위치를 제공한다. 모델은 필요한 부분을 다시 읽을 수 있다.

[실제 Bash 실행 코드](https://github.com/microsoft/FreeHand/blob/main/src/freehand/runtime/agent.py)

### 4.2. 작업에 적합한 도구를 직접 생성

전용 도구 중심의 하네스에서는 모델이 제공된 인터페이스를 조합하여 작업을 수행한다.

FreeHand에서는 모델이 셸 명령이나 스크립트를 작성하여 여러 작업을 하나의 도구 호출로 처리할 수 있다.

```mermaid
flowchart TD
    subgraph A["개별 도구 호출"]
        A1["LLM"] --> A2["파일 읽기"]
        A2 --> A3["LLM"]
        A3 --> A4["데이터 검색"]
        A4 --> A5["LLM"]
        A5 --> A6["결과 가공"]
    end

    subgraph B["스크립트 기반 실행"]
        B1["LLM"] --> B2["Bash"]
        B2 --> B3["파일 읽기 및 검색"]
        B3 --> B4["데이터 가공"]
        B4 --> B5["필요한 결과만 반환"]
    end
```

예를 들어 대량의 로그를 분석할 때 전체 로그를 컨텍스트에 포함하지 않고, Python이나 `grep`, `awk` 등의 명령으로 필요한 정보만 추출할 수 있다.

연구진의 78페이지 기업 공시 문서 분석 사례에서도 이러한 차이가 나타났다.

| 항목 | OpenCode | FreeHand |
|---|---:|---:|
| 누적 입력 토큰 | 909만 | 116만 |
| API 비용 | $13.09 | $2.66 |

두 하네스의 최종 평가 점수는 동일했다. FreeHand는 PDF를 텍스트로 변환한 뒤 필요한 부분을 선택적으로 조회했다.

출처: [FreeHand 논문](https://arxiv.org/abs/2612.02442)

### 4.3. 모델 주도 타임아웃

오래 걸리는 작업의 경우 모델이 직접 실행 시간을 지정할 수 있다.

```json
{
  "command": "python train.py",
  "timeout_s": 3600,
  "description": "모델 학습 실행"
}
```

필요하다면 프로세스를 백그라운드에서 실행하고, 이후 로그를 조회하는 방식도 사용할 수 있다.

논문에서는 30초의 고정 타임아웃을 사용하는 mini-swe-agent와 FreeHand를 비교하였다.

특정 최적화 과제의 실행 결과는 다음과 같다.

| 항목 | mini-swe-agent | FreeHand |
|---|---:|---:|
| 도구 호출 횟수 | 403회 | 42회 |
| API 비용 | $70.77 | $2.28 |

FreeHand는 장시간 연산에 충분한 타임아웃을 지정하여 반복적인 상태 확인에 따른 추론 비용을 줄였다.

위 두 사례는 개별 과제의 실행 기록이며, 전체 작업에서 동일한 효과가 발생한다는 의미는 아니다.

출처: [FreeHand 논문](https://arxiv.org/abs/2612.02442)

### 4.4. 이미지 인식

FreeHand는 별도의 이미지 조회 도구도 제공하지 않는다.

대신 모델이 이미지 파일을 LLM API의 이미지 입력 형식에 맞게 변환하고, 자신의 컨텍스트 파일에 직접 삽입한다.

```mermaid
flowchart TD
    A["이미지 파일 또는 스크린샷"]
    --> B["Bash로 이미지 가공"]
    --> C["Base64 인코딩"]
    --> D["transcript.json에 이미지 삽입"]
    --> E["다음 LLM 호출에서 이미지 인식"]
```

이미지의 크기를 조절하거나 필요한 영역만 잘라서 삽입할 수 있으며, 인식이 끝난 이미지는 컨텍스트에서 제거할 수 있다.

---

## 5. 모델 주도 컨텍스트 관리

FreeHand의 가장 독특한 특징은 **모델이 자신의 컨텍스트를 직접 편집할 수 있다는 점**이다.

### 5.1. 기존 컨텍스트 압축 방식

일반적인 에이전트 하네스에서는 컨텍스트 사용량이 일정한 임계치에 도달하면 자동 압축(Compaction)을 수행한다.

```mermaid
flowchart TD
    A["컨텍스트 누적"] --> B{"임계치 초과?"}
    B -->|No| C["작업 계속"]
    B -->|Yes| D["이전 대화 요약"]
    D --> E["요약본으로 컨텍스트 교체"]
    E --> C
    C --> A
```

이 방식은 컨텍스트 한도를 관리하기 쉽지만, 실제 작업에서 어떤 정보가 필요한지와 무관하게 압축이 수행될 수 있다.

또한 일반적인 요약 방식에서는 중요한 정보가 손실될 수 있다.

### 5.2. 편집 가능한 컨텍스트 파일

FreeHand는 각 세션의 컨텍스트를 `transcript.json`에 저장한다.

```text
~/.freehand/
└── sessions/
    └── <session-id>/
        ├── transcript.json
        ├── config.json
        ├── log/
        └── .state/
```

`transcript.json`에는 LLM API에 전달되는 메시지가 제공자별 네이티브 형식으로 저장된다.

시스템 프롬프트에는 해당 파일의 경로와 함께 내용을 삭제, 축약 또는 재구성할 수 있다는 설명이 포함된다.

모델은 별도의 압축 도구 없이 Bash로 이 파일을 수정한다.

```mermaid
flowchart TD
    A["LLM 추론"] --> B{"컨텍스트 정리가 필요한가?"}
    B -->|No| C["일반 작업 수행"]
    B -->|Yes| D["Bash로 transcript.json 편집"]
    D --> E["하네스가 변경 감지"]
    E --> F["수정된 컨텍스트 로딩"]
    C --> G["상태 정보 및 실행 결과 추가"]
    F --> G
    G --> A
```

### 5.3. 선택적 컨텍스트 편집

모델은 전체 대화를 요약할 필요가 없다.

작업에 필요한 정보는 원문 그대로 유지하면서 불필요한 정보만 선택적으로 제거하거나 축약할 수 있다.

다음은 이러한 편집 방식을 설명하기 위한 가상의 예시이다.

| 컨텍스트 구성 | 편집 전 | 편집 후 |
|---|---:|---:|
| 사용자 요구사항 | 2,000 | 2,000 |
| 소스코드 조회 결과 | 28,000 | 2,000 |
| 실패한 구현 시도 | 15,000 | 500 |
| 테스트 실행 로그 | 30,000 | 0 |
| 현재 구현 및 계획 | 5,000 | 5,000 |
| **합계** | **80,000** | **9,500** |

단위: 토큰

예를 들어 성공한 테스트의 상세 로그를 제거하거나, 실패한 구현 시도의 원인만 남기는 방식이다.

압축 시점과 대상, 방법은 모델이 결정한다.

### 5.4. 컨텍스트 변경 감지 및 복구

하네스는 파일의 SHA 해시를 비교하여 모델이 컨텍스트를 편집했는지 확인한다.

핵심 구현을 단순화하면 다음과 같다.

```python
raw = transcript_path.read_bytes()

if sha(raw) == self.transcript_sha:
    return

tail = self.items[self.saved_len:]
data = json.loads(raw.decode("utf-8"))
items = data["items"]

self.items = items + tail
```

수정된 컨텍스트를 로딩하고, 파일이 마지막으로 저장된 이후 발생한 도구 호출 및 실행 결과를 뒤에 추가한다.

컨텍스트 편집 과정에서 오류가 발생하면 다음과 같이 처리한다.

| 상황 | 처리 방식 |
|---|---|
| 잘못된 JSON 형식 | 기존 컨텍스트 유지 |
| API가 수정된 메시지 구조를 거부 | 마지막으로 정상 처리된 컨텍스트 복원 |
| 중요한 정보 삭제 | 의미적 손실에 대한 자동 복구 없음 |

활성 컨텍스트와 사용자에게 표시되는 세션 기록은 별도로 관리된다. 따라서 모델이 컨텍스트를 축약하더라도 사용자 인터페이스의 기존 대화 기록까지 사라지는 것은 아니다.

[컨텍스트 편집 구현](https://github.com/microsoft/FreeHand/blob/main/src/freehand/runtime/agent.py)

### 5.5. 실제 컨텍스트 편집 빈도

연구진은 모델이 실제로 얼마나 자주 컨텍스트를 편집하는지도 분석하였다.

| 벤치마크 | 컨텍스트를 편집한 과제 비율 |
|---|---:|
| AutomationBench | 0.2% |
| Terminal-Bench Science | 58.6~64.3% |
| OSWorld 2.1 | 77.8~91.7% |

GPT-6 Astra와 Claude Opus 5.5의 실행 기록을 기준으로 집계한 결과이다. OSWorld에서는 이미지 삽입과 제거도 컨텍스트 편집에 포함된다.

비교적 짧은 자동화 작업에서는 컨텍스트 편집이 거의 발생하지 않았지만, 장시간 실행되거나 이미지를 많이 사용하는 작업에서는 편집 빈도가 높았다.

출처: [FreeHand 논문, Table 8](https://arxiv.org/abs/2612.02442)

### 5.6. 자동 압축 옵션

현재 공개된 FreeHand는 기존 하네스와 유사한 임계치 기반 자동 압축도 지원한다.

```json
{
  "compaction": {
    "enabled": true,
    "threshold_tokens": 100000,
    "reserve_tokens": 16384,
    "keep_recent_tokens": 20000
  }
}
```

기본값은 비활성화이며, 사용자가 필요에 따라 활성화할 수 있다.

[컨텍스트 압축 설정 문서](https://github.com/microsoft/FreeHand/blob/main/docs/config.md#optional-context-compaction)

---

## 6. 확장성 및 호환성

### 6.1. MCP

FreeHand는 MCP(Model Context Protocol)를 지원하지만, MCP 도구를 LLM의 Function Calling 인터페이스에 직접 등록하지 않는다.

대신 CLI를 통해 MCP 서버에 접근한다.

```bash
# 서버의 도구 목록 조회
freehand mcp tools files

# 특정 도구의 스키마 조회
freehand mcp tools files read_file

# 도구 실행
freehand mcp call files read_file '{"path":"todo.md"}'
```

```mermaid
flowchart TD
    subgraph A["일반적인 MCP 연동"]
        A1["LLM"] --> A2["등록된 MCP 도구 스키마"]
        A2 --> A3["MCP Client"]
        A3 --> A4["MCP Servers"]
    end

    subgraph B["FreeHand"]
        B1["LLM"] --> B2["Bash"]
        B2 --> B3["freehand mcp"]
        B3 --> B4["MCP Servers"]
    end
```

초기 컨텍스트에는 연결된 MCP 서버의 이름과 접근 방법만 제공된다.

모델은 필요한 시점에 도구 목록과 스키마를 조회한다. 이러한 지연 로딩(Lazy Loading) 방식은 사용하지 않는 도구의 정의가 컨텍스트에 포함되는 것을 방지한다.

### 6.2. Agent Skills

[Agent Skills](https://agentskills.io/) 형식의 `SKILL.md`를 지원한다.

주요 스킬 탐색 경로는 다음과 같다.

```text
~/.freehand/skills/

<project>/.agents/skills/
<project>/.freehand/skills/
```

모델에게는 각 스킬의 이름, 설명, 파일 경로만 제공되며, 필요한 경우 Bash로 `SKILL.md`를 직접 읽는다.

`AGENTS.md`도 지원하며, 해당 디렉터리에 `AGENTS.md`가 없으면 `CLAUDE.md`를 대체 지침으로 사용한다.

프로젝트에 포함된 지침과 스킬의 자동 로딩은 프로젝트 신뢰 설정에 따라 결정된다.

### 6.3. 사용자 인터페이스 및 외부 연동

FreeHand는 모델에게 제공하는 인터페이스를 최소화하지만, 사용자 편의 기능은 별도로 제공한다.

| 기능 | 설명 |
|---|---|
| CLI | 터미널 기반 대화형 인터페이스 |
| Web UI | 로컬 브라우저 기반 인터페이스 |
| Desktop | Electron 기반 데스크톱 앱 |
| ACP | Agent Client Protocol 기반 외부 클라이언트 연동 |
| Headless | 비대화형 에이전트 실행 |
| Session | 세션 저장 및 재개 |
| Steering | 작업 도중 사용자 메시지 전달 |
| Undo | 턴별 파일 스냅샷 복원 |
| Model Switching | 세션 내 모델 및 제공자 변경 |
| Hooks | 사용자 정의 생명주기 이벤트 처리 |

OpenAI, Anthropic, Azure, Amazon Bedrock, Google Vertex AI 및 OpenAI 호환 API 등을 지원한다.

[사용 방법 및 확장 기능 문서](https://github.com/microsoft/FreeHand/blob/main/docs/usage.md)

---

## 7. 벤치마크 및 연구 결과

### 7.1. 평가 환경

연구진은 5개 벤치마크에서 FreeHand와 기존 하네스를 비교하였다.

| 벤치마크 | 평가 영역 |
|---|---|
| Terminal-Bench 4 | 터미널 및 시스템 작업 |
| Terminal-Bench Science | 과학 및 수치 연산 |
| Agents' Last Exam | 연구 및 엔지니어링 |
| OSWorld 2.1 | GUI 및 컴퓨터 조작 |
| AutomationBench | 업무 자동화 |

GPT-6 Astra와 Claude Opus 5.5는 5개 벤치마크 모두에서 평가하였으며, Gemini 4 Carbon은 Terminal-Bench 4에서 평가하였다.

### 7.2. 기존 하네스와의 비교

GPT-6 Astra를 사용한 FreeHand와 Codex의 비교 결과는 다음과 같다.

| 벤치마크 | Codex | FreeHand | 성능 차이 |
|---|---:|---:|---:|
| Terminal-Bench 4 | 54.6% | 57.1% | +2.5%p |
| Terminal-Bench Science | 58.1% | 63.8% | +5.7%p |
| Agents' Last Exam | 63.6% | 67.5% | +3.9%p |
| OSWorld 2.1 | 68.3% | 76.2% | +7.9%p |
| AutomationBench | 44.8% | 49.5% | +4.7%p |

과제당 평균 API 비용은 다음과 같다.

| 벤치마크 | Codex | FreeHand |
|---|---:|---:|
| Terminal-Bench 4 | $5.88 | $3.12 |
| Terminal-Bench Science | $12.99 | $7.71 |
| Agents' Last Exam | $4.45 | $1.92 |
| OSWorld 2.1 | $14.94 | $3.96 |
| AutomationBench | $0.89 | $0.56 |

연구진은 최상위 모델을 사용한 전체 11개 실험 설정에서 모델 제공사의 공식 하네스보다 높은 점수와 낮은 비용을 기록했다고 보고하였다.

- 평균 평가 점수: **5.1%p 향상**
- 평균 API 비용: **49% 절감**
- 통제된 재실험에서 비교 대상 하네스의 실행 시간: FreeHand보다 평균 17~62% 길었음

OpenCode, Pi, DeepSeek Harness, mini-swe-agent와의 비교에서도 FreeHand가 높은 성능을 기록하였다.

출처: [FreeHand 논문](https://arxiv.org/abs/2612.02442), [공식 프로젝트 사이트](https://microsoft.github.io/FreeHand/)

### 7.3. 모델의 능력에 따른 성능 차이

하위 모델에서는 반대 결과가 나타났다.

Terminal-Bench 4의 평가 결과는 다음과 같다.

| 모델 | 제공사 공식 하네스 | FreeHand |
|---|---:|---:|
| GPT-6 Astra | 54.6% | **57.1%** |
| GPT-6 Sol | **34.9%** | 29.2% |
| Claude Opus 5.5 | 54.9% | **61.9%** |
| Claude Sonnet 5.5 | **41.6%** | 34.9% |
| DeepSeek V4.1 Flash | **28.9%** | 23.8% |

하네스가 제공하는 사전 정의된 전략과 도구가 모델의 부족한 문제 해결 능력을 보완할 수 있음을 보여주는 결과이다.

즉, 최소주의 하네스가 모든 모델에 유리한 것은 아니다.

### 7.4. 절제 연구(Ablation Study)

연구진은 FreeHand의 구성요소를 변경하면서 어떤 설계가 성능과 비용에 영향을 주는지 분석하였다.

GPT-6 Astra를 사용한 Agents' Last Exam의 결과는 다음과 같다.

| 구성 | 평가 점수 | 과제당 비용 |
|---|---:|---:|
| FreeHand | 67.5% | $1.92 |
| 모델 주도 관리 제거 | 67.7% | $2.28 |
| Codex 프롬프트 및 도구 적용 | 63.7% | $3.23 |
| 기존 Codex | 63.6% | $4.45 |

Terminal-Bench 4의 결과는 다음과 같다.

| 구성 | 평가 점수 | 과제당 비용 |
|---|---:|---:|
| FreeHand | 57.1% | $3.12 |
| 모델 주도 관리 제거 | 56.8% | $3.35 |
| Codex 프롬프트 및 도구 적용 | 54.6% | $4.78 |
| 기존 Codex | 54.6% | $5.88 |

모델 주도 관리 제거 실험에서는 컨텍스트 직접 편집과 상태 정보 제공을 제거하고, 컨텍스트 한도의 90%에 도달하면 자동 압축하도록 변경하였다.

평가 점수에서는 뚜렷한 차이가 확인되지 않았지만 비용은 증가하였다.

반면 FreeHand에 Codex의 시스템 프롬프트와 전용 도구를 적용한 경우 평가 점수가 하락하고 비용이 증가하였다. 다만 평가 점수의 차이는 다중 비교 보정 이후 통계적 유의성이 확인되지 않았다.

이 실험은 다음과 같은 결과를 보여준다.

- 모델 주도 컨텍스트 관리는 주로 입력 토큰 및 비용 절감에 기여하였다.
- 시스템 프롬프트와 도구를 최소화한 구성은 비용 절감과 함께 더 높은 평가 점수를 기록하였다.
- 시스템 프롬프트와 도구를 함께 변경했으므로 각각의 독립적인 효과는 구분할 수 없다.

출처: [FreeHand 논문](https://arxiv.org/abs/2612.02442)

---

## 8. 보안 및 한계

### 8.1. 샌드박스 부재

FreeHand는 자체적인 샌드박스나 명령 실행 승인 시스템을 제공하지 않는다.

Bash 명령은 FreeHand를 실행한 사용자의 권한으로 실행된다.

```mermaid
flowchart TD
    A["LLM"] --> B["Bash"]
    B --> C["사용자 권한"]
    C --> D["프로젝트 파일"]
    C --> E["다른 디렉터리"]
    C --> F["네트워크"]
    C --> G["인증 정보"]
```

따라서 모델은 사용자의 권한 범위 내에서 프로젝트 외부 파일, 환경변수, SSH 키, API 키 등에 접근할 수 있다.

환경변수 필터링이나 명령 실행 전 Hook을 통한 차단 기능은 지원하지만, OS 수준의 격리를 제공하지는 않는다.

프로젝트 신뢰 설정 역시 프로젝트 지침 및 스킬의 자동 로딩 여부를 결정할 뿐, 파일 접근 권한을 제한하지 않는다.

공식 문서에서는 신뢰할 수 없는 프로젝트를 다루거나 무인 작업을 실행할 경우 Docker 또는 VM을 사용하도록 안내한다.

```mermaid
flowchart TD
    subgraph A["Host"]
        B["사용자 파일 및 인증 정보"]
        subgraph C["Container"]
            D["FreeHand Runtime"]
            D --> E["Bash"]
            E --> F["작업 디렉터리"]
        end
    end
```

외부 컨테이너를 사용하더라도 마운트된 파일에 대한 수정이나 네트워크를 통한 정보 유출 가능성은 남는다.

- [Security Model](https://github.com/microsoft/FreeHand/blob/main/docs/security.md)
- [Running Freehand in a Container](https://github.com/microsoft/FreeHand/blob/main/docs/container.md)

### 8.2. 컨텍스트 관리의 불확실성

모델에 컨텍스트 관리 권한을 위임하는 방식에도 한계가 있다.

- 중요한 사용자 요구사항을 실수로 제거할 수 있다.
- 압축을 적절한 시점에 수행하지 않아 컨텍스트 한도를 초과할 수 있다.
- 메시지 수정으로 인해 프롬프트 캐시 효율이 저하될 수 있다.
- 컨텍스트의 구조적 유효성은 검사할 수 있지만 의미적 손실까지 검증하기는 어렵다.

이는 모델의 컨텍스트 관리 능력에 의존하는 구조에서 발생하는 문제이다.

### 8.3. 벤치마크의 한계

공개된 연구 결과를 해석할 때도 다음 사항을 고려해야 한다.

- 모든 개별 성능 차이가 통계적으로 유의한 것은 아니다.
- 비용은 실험에 사용된 모델과 API 가격을 기준으로 계산되었다.
- 절제 연구는 GPT-6 Astra와 2개 벤치마크를 대상으로 수행되었다.
- 샌드박스 및 승인 절차를 포함한 실제 운영 환경의 보안성과 사용성은 별도의 평가가 필요하다.
- 논문은 arXiv 프리프린트이며, 공개된 벤치마크는 연구진의 자체 평가 결과이다.

---

## 9. 정리

FreeHand의 핵심 설계 원칙은 다음과 같다.

| 설계 원칙 | 구현 방식 |
|---|---|
| 전략의 자율성 | 최소한의 시스템 프롬프트 |
| 실행의 자율성 | Bash 기반 범용 도구 |
| 기억의 자율성 | 편집 가능한 컨텍스트 |
| 상태 인지 | 토큰, 비용, 시간 정보 제공 |
| 확장성 | MCP 및 Skills 지연 로딩 |

FreeHand는 에이전트 하네스의 역할을 모델에게 문제 해결 방법을 지시하는 것에서, 모델이 스스로 문제를 해결할 수 있는 환경을 제공하는 것으로 전환한다.

연구 결과는 모델의 능력이 향상됨에 따라 기존 하네스의 복잡한 지침과 전용 도구가 오히려 비효율의 원인이 될 수 있음을 보여준다.

다만 문제 해결 전략의 자율성과 실행 권한의 제한은 별개의 문제이다. 샌드박스, 인증 정보 보호, 네트워크 격리와 같은 보안 기능은 모델의 작업 전략을 결정하지 않으면서도 외부에서 강제할 수 있다.

FreeHand는 모델의 발전에 맞추어 **하네스가 무엇을 결정해야 하고, 무엇을 모델에게 위임해야 하는지** 재검토할 필요가 있음을 보여주는 사례이다.

---

## 참고 자료

- [Freehand: The Bitter Lesson Comes to Agent Harnesses](https://arxiv.org/abs/2612.02442)
- [FreeHand 공식 프로젝트 사이트](https://microsoft.github.io/FreeHand/)
- [FreeHand GitHub Repository](https://github.com/microsoft/FreeHand)
- [FreeHand 시스템 프롬프트](https://github.com/microsoft/FreeHand/blob/main/src/freehand/prompt.md)
- [FreeHand Agent Runtime](https://github.com/microsoft/FreeHand/blob/main/src/freehand/runtime/agent.py)
- [FreeHand Benchmark Documentation](https://github.com/microsoft/FreeHand/blob/main/docs/benchmarks.md)
- [The Bitter Lesson — Richard Sutton](http://www.incompleteideas.net/IncIdeas/BitterLesson.html)

2026년 12월 8일 기준 공개된 소스코드, 공식 문서 및 연구 자료를 기반으로 작성하였다. 논문의 세부 실험 결과는 공개된 미러 및 해설 자료를 교차 확인하였으며, 벤치마크를 독립적으로 재현하지는 않았다.

---

*이 글은 사람의 확인을 거쳤으나 AI로 작성되어 부정확할 수 있습니다.*
